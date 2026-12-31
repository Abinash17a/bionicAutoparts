// src/lib/attribution/clientAttribution.ts

export interface LeadAttribution {
  channel: string;
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  msclkid?: string;
  fbclid?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landingPage?: string;
  referrer?: string;
  capturedAt?: string;
}

const STORAGE_KEY = 'uap_lead_attribution_v1';

function cleanParam(val: string | null): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, 250) : undefined;
}

function inferChannel(params: {
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  msclkid?: string;
  fbclid?: string;
  utm_source?: string;
  utm_medium?: string;
  referrer?: string;
}): string {
  if (params.gclid || params.gbraid || params.wbraid) return 'Google Ads';
  if (params.msclkid) return 'Bing Ads';
  if (params.fbclid) return 'Meta Ads';

  const src = (params.utm_source || '').toLowerCase();
  const med = (params.utm_medium || '').toLowerCase();
  if (src) {
    if (med.includes('cpc') || med.includes('ppc') || med.includes('paid')) {
      return `${params.utm_source} (Paid)`;
    }
    return params.utm_source!;
  }

  const ref = (params.referrer || '').toLowerCase();
  if (!ref) return 'Direct';
  if (ref.includes('google.')) return 'Google Organic';
  if (ref.includes('bing.')) return 'Bing Organic';
  if (ref.includes('yahoo.') || ref.includes('duckduckgo.')) return 'Organic Search';
  if (ref.includes('facebook.') || ref.includes('instagram.') || ref.includes('t.co')) return 'Social';
  return 'Referral';
}

export function captureAttributionFromUrl(): LeadAttribution | null {
  if (typeof window === 'undefined') return null;

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const gclid = cleanParam(searchParams.get('gclid'));
    const gbraid = cleanParam(searchParams.get('gbraid'));
    const wbraid = cleanParam(searchParams.get('wbraid'));
    const msclkid = cleanParam(searchParams.get('msclkid'));
    const fbclid = cleanParam(searchParams.get('fbclid'));
    const utm_source = cleanParam(searchParams.get('utm_source'));
    const utm_medium = cleanParam(searchParams.get('utm_medium'));
    const utm_campaign = cleanParam(searchParams.get('utm_campaign'));
    const utm_term = cleanParam(searchParams.get('utm_term'));
    const utm_content = cleanParam(searchParams.get('utm_content'));

    const hasAdOrUtmParams = Boolean(
      gclid || gbraid || wbraid || msclkid || fbclid || utm_source || utm_campaign
    );

    const existing = getStoredAttribution();
    // Preserve existing ad/UTM attribution during multi-page navigation unless a fresh campaign click arrives
    if (existing && !hasAdOrUtmParams) {
      return existing;
    }

    const rawReferrer = document.referrer || '';
    const isExternalReferrer =
      rawReferrer && !rawReferrer.toLowerCase().includes('usausedautopart.com');
    const referrer = isExternalReferrer ? rawReferrer.slice(0, 300) : undefined;
    const landingPage = `${window.location.pathname}${window.location.search}`.slice(0, 300);

    const attribution: LeadAttribution = {
      channel: inferChannel({
        gclid,
        gbraid,
        wbraid,
        msclkid,
        fbclid,
        utm_source,
        utm_medium,
        referrer,
      }),
      ...(gclid ? { gclid } : {}),
      ...(gbraid ? { gbraid } : {}),
      ...(wbraid ? { wbraid } : {}),
      ...(msclkid ? { msclkid } : {}),
      ...(fbclid ? { fbclid } : {}),
      ...(utm_source ? { utm_source } : {}),
      ...(utm_medium ? { utm_medium } : {}),
      ...(utm_campaign ? { utm_campaign } : {}),
      ...(utm_term ? { utm_term } : {}),
      ...(utm_content ? { utm_content } : {}),
      landingPage,
      ...(referrer ? { referrer } : {}),
      capturedAt: new Date().toISOString(),
    };

    const serialized = JSON.stringify(attribution);
    window.sessionStorage.setItem(STORAGE_KEY, serialized);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    return attribution;
  } catch {
    return null;
  }
}

export function getStoredAttribution(): LeadAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.sessionStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LeadAttribution;
    return parsed && typeof parsed.channel === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function formatAttributionSummary(attr?: LeadAttribution | null): string {
  if (!attr) return '';
  const parts: string[] = [];
  if (attr.channel) parts.push(attr.channel);
  if (attr.utm_campaign) parts.push(`Campaign: ${attr.utm_campaign}`);
  if (attr.utm_term) parts.push(`Keyword: ${attr.utm_term}`);
  if (attr.gclid) parts.push(`GCLID: ${attr.gclid}`);
  if (attr.landingPage) parts.push(`Landing: ${attr.landingPage}`);
  return parts.join(' | ');
}

export function sanitizeAttributionPayload(raw: unknown): LeadAttribution | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const str = (k: string): string | undefined =>
    typeof r[k] === 'string' && r[k].trim() ? (r[k] as string).trim().slice(0, 300) : undefined;

  const channel = str('channel');
  if (!channel) return undefined;

  const clean: LeadAttribution = { channel };
  for (const key of [
    'gclid',
    'gbraid',
    'wbraid',
    'msclkid',
    'fbclid',
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'landingPage',
    'referrer',
    'capturedAt',
  ] as const) {
    const val = str(key);
    if (val) clean[key] = val;
  }
  return clean;
}
