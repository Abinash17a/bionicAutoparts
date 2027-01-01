import { NextRequest, NextResponse } from 'next/server';
import { requirePortalAuth } from '@/lib/firebase/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const adminUser = await requirePortalAuth(req);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
  }

  const secret = (process.env.GOOGLE_ADS_OFFLINE_FEED_SECRET || '')
    .trim()
    .replace(/^["']+|["',]+$/g, '')
    .trim();
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com').replace(
    /\/+$/,
    ''
  );

  return NextResponse.json(
    {
      configured: Boolean(secret),
      feedUrl: `${baseUrl}/api/feeds/google-ads-conversions.csv`,
      username: 'googleads',
      password: secret,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
