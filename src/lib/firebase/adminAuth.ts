// src/lib/firebase/adminAuth.ts
/**
 * Server-side Firebase ID Token verifier for protected /portal/inventory APIs.
 * Uses firebase-admin when service account env vars are configured, with a
 * secure fallback to Firebase Identity Toolkit token lookup using the project API key.
 */

import { NextRequest } from 'next/server';

export interface VerifiedAdminUser {
  uid: string;
  email: string;
}

async function verifyWithFirebaseAdmin(idToken: string): Promise<VerifiedAdminUser | null> {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawPrivateKey) {
    return null;
  }

  try {
    const admin = await import('firebase-admin');
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
        }),
      });
    }
    const decoded = await admin.auth().verifyIdToken(idToken);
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
  const apiKey =
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyBOXBoXapIbxAstcNavve3xgDa5iajoWIg';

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

    if (!res.ok) return null;
    const data = await res.json();
    const user = data?.users?.[0];
    if (!user?.localId) return null;

    return {
      uid: user.localId,
      email: user.email || '',
    };
  } catch (err) {
    console.error('[AdminAuth] Identity Toolkit lookup failed:', err);
    return null;
  }
}

export async function requirePortalAuth(
  req: NextRequest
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
