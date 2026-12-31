// src/lib/firebase/adminAuth.ts
/**
 * Server-side Firebase ID Token verifier for protected /portal/inventory APIs.
 * Sanitizes env vars (strips accidental quotes/trailing commas from JSON pastes)
 * and falls back cleanly to Firebase Identity Toolkit token lookup.
 */

import { NextRequest } from 'next/server';

export interface VerifiedAdminUser {
  uid: string;
  email: string;
}

const DEFAULT_WEB_API_KEY = 'AIzaSyBOXBoXapIbxAstcNavve3xgDa5iajoWIg';

function cleanEnv(val?: string): string {
  return (val || '').trim().replace(/^["']+|["',]+$/g, '').trim();
}

async function verifyWithFirebaseAdmin(idToken: string): Promise<VerifiedAdminUser | null> {
  const projectId = cleanEnv(process.env.FIREBASE_PROJECT_ID);
  const clientEmail = cleanEnv(process.env.FIREBASE_CLIENT_EMAIL);
  const rawPrivateKey = cleanEnv(process.env.FIREBASE_PRIVATE_KEY);

  if (!projectId || !clientEmail || !rawPrivateKey) {
    return null;
  }

  try {
    const admin = await import('firebase-admin');
    const appName = 'portal-inventory-admin';
    let app = admin.apps.find((a) => a?.name === appName);
    if (!app) {
      app = admin.initializeApp(
        {
          credential: admin.credential.cert({
            projectId,
            clientEmail,
            privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
          }),
        },
        appName
      );
    }
    const decoded = await app.auth().verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email || '',
    };
  } catch (err) {
    console.warn('[AdminAuth] firebase-admin verifyIdToken failed, trying Identity Toolkit fallback:', err);
    return null;
  }
}

async function verifyWithIdentityToolkit(idToken: string): Promise<VerifiedAdminUser | null> {
  const candidates = Array.from(
    new Set([cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY), DEFAULT_WEB_API_KEY].filter(Boolean))
  );

  for (const apiKey of candidates) {
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
          cache: 'no-store',
        }
      );

      if (!res.ok) continue;
      const data = await res.json();
      const user = data?.users?.[0];
      if (user?.localId) {
        return {
          uid: user.localId,
          email: user.email || '',
        };
      }
    } catch (err) {
      console.error('[AdminAuth] Identity Toolkit lookup failed:', err);
    }
  }

  return null;
}

export async function requirePortalAuth(
  req: Request | NextRequest
): Promise<VerifiedAdminUser | null> {
  const authHeader = req.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match || !match[1]) return null;

  const idToken = match[1].trim();
  if (!idToken) return null;

  const viaAdmin = await verifyWithFirebaseAdmin(idToken);
  if (viaAdmin) return viaAdmin;

  return verifyWithIdentityToolkit(idToken);
}
