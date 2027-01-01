import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';

export const dynamic = 'force-dynamic';

function cleanSecret(raw?: string): string {
  return (raw || '').trim().replace(/^["']+|["',]+$/g, '').trim();
}

function safeEquals(a: string, b: string): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function isAuthorized(req: NextRequest, expectedSecret: string): boolean {
  const authHeader = req.headers.get('authorization') || '';
  if (/^Basic\s+/i.test(authHeader)) {
    const b64 = authHeader.replace(/^Basic\s+/i, '').trim();
    try {
      const decoded = Buffer.from(b64, 'base64').toString('utf8');
      const idx = decoded.indexOf(':');
      const pass = idx >= 0 ? decoded.slice(idx + 1).trim() : '';
      if (safeEquals(pass, expectedSecret)) {
        return true;
      }
    } catch {
      return false;
    }
  }

  const token = (req.nextUrl.searchParams.get('token') || '').trim();
  if (token && safeEquals(token, expectedSecret)) {
    return true;
  }

  return false;
}

function toMillis(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (raw instanceof Date) {
    const ms = raw.getTime();
    return Number.isNaN(ms) ? null : ms;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const ms = Date.parse(trimmed);
    return Number.isNaN(ms) ? null : ms;
  }
  if (typeof raw === 'object') {
    const obj = raw as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') {
      const ms = obj.toMillis();
      return Number.isFinite(ms) ? ms : null;
    }
    if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
      return obj.seconds * 1000;
    }
  }
  return null;
}

function formatGoogleAdsTimestamp(ms: number): string {
  const date = new Date(ms);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day} ${hour}:${map.minute}:${map.second}`;
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function GET(req: NextRequest) {
  const expectedSecret = cleanSecret(process.env.GOOGLE_ADS_OFFLINE_FEED_SECRET);
  if (!expectedSecret) {
    return new NextResponse('Feed secret not configured', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  // Verify credentials BEFORE any Firestore query (0 reads on unauthorized probes)
  if (!isAuthorized(req, expectedSecret)) {
    return new NextResponse('Unauthorized', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Google Ads Offline Conversions"',
        'Cache-Control': 'no-store',
      },
    });
  }

  try {
    const conversionName =
      (req.nextUrl.searchParams.get('conversionName') || '').trim() || 'Import Qualified Leads';

    // Single-field query requires no composite Firestore index
    const snap = await getDocs(
      query(collection(db, 'submissions'), where('status', '==', 'Approved'))
    );

    const nowMs = Date.now();
    // Stay safely inside Google Ads' 90-day click conversion window to avoid CLICK_TOO_OLD errors
    const cutoffMs = nowMs - 89 * 24 * 60 * 60 * 1000;

    const byGclid = new Map<
      string,
      { gclid: string; effectiveMs: number; saleValue: number | null }
    >();

    for (const docSnap of snap.docs) {
      const d = docSnap.data() as Record<string, any>;
      const gclid = String(d.gclid || d.attribution?.gclid || '').trim();
      if (!gclid) continue;

      const createdMs = toMillis(d.createdAt);
      const convertedMs = toMillis(d.convertedAt);
      if (createdMs === null && convertedMs === null) continue;

      const anchorMs = createdMs ?? convertedMs!;
      if (anchorMs < cutoffMs) continue;

      const baseMs =
        convertedMs !== null && (createdMs === null || convertedMs >= createdMs + 60_000)
          ? convertedMs
          : anchorMs + 60_000;
      const clampedMs = Math.min(baseMs, nowMs - 5_000);

      const rawVal = d.saleValue != null && d.saleValue !== '' ? Number(d.saleValue) : NaN;
      const saleValue = Number.isFinite(rawVal) && rawVal > 0 ? rawVal : null;

      const existing = byGclid.get(gclid);
      if (!existing || (saleValue ?? 0) > (existing.saleValue ?? 0)) {
        byGclid.set(gclid, { gclid, effectiveMs: clampedMs, saleValue });
      }
    }

    const rows = Array.from(byGclid.values()).sort((a, b) => b.effectiveMs - a.effectiveMs);

    const lines: string[] = [
      'Parameters:TimeZone=America/New_York',
      'Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency',
    ];

    for (const row of rows) {
      const convTime = formatGoogleAdsTimestamp(row.effectiveMs);
      const convVal = row.saleValue !== null ? row.saleValue.toFixed(2) : '';
      const convCurr = row.saleValue !== null ? 'USD' : '';
      lines.push(
        [
          escapeCsvCell(row.gclid),
          escapeCsvCell(conversionName),
          escapeCsvCell(convTime),
          escapeCsvCell(convVal),
          escapeCsvCell(convCurr),
        ].join(',')
      );
    }

    const csvBody = lines.join('\n') + '\n';

    return new NextResponse(csvBody, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="google-ads-conversions.csv"',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch (error: any) {
    console.error('Error generating Google Ads offline conversions CSV:', error);
    return new NextResponse('Error generating CSV feed', {
      status: 500,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
