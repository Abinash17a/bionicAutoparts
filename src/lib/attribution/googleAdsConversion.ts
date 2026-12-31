// src/lib/attribution/googleAdsConversion.ts

export interface EnhancedConversionInput {
  email?: string | null;
  phone?: string | null;
  name?: string | null;
  zipCode?: string | null;
}

function normalizeEmail(raw?: string | null): string | undefined {
  const email = (raw || '').trim().toLowerCase();
  return email && email.includes('@') ? email : undefined;
}

function normalizeUsPhoneE164(raw?: string | null): string | undefined {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return undefined;
}

function buildAddressPayload(
  name?: string | null,
  zipCode?: string | null
): Record<string, string> | undefined {
  const address: Record<string, string> = {};

  const trimmedName = (name || '').trim();
  if (trimmedName) {
    const parts = trimmedName.split(/\s+/);
    if (parts[0]) address.first_name = parts[0].toLowerCase();
    if (parts.length > 1) address.last_name = parts.slice(1).join(' ').toLowerCase();
  }

  const postalMatch = (zipCode || '').trim().match(/^\d{5}/);
  if (postalMatch) {
    address.postal_code = postalMatch[0];
  }

  if (Object.keys(address).length === 0) return undefined;
  address.country = 'US';
  return address;
}

/**
 * Sends normalized customer identifiers to Google tag (`gtag('set', 'user_data', ...)`).
 * Google's tag automatically SHA-256 hashes these fields in the browser before transmission.
 */
export function setGoogleAdsEnhancedUserData(input: EnhancedConversionInput): void {
  if (typeof window === 'undefined') return;
  const win = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof win.gtag !== 'function') return;

  const userData: Record<string, unknown> = {};
  const email = normalizeEmail(input.email);
  const phoneNumber = normalizeUsPhoneE164(input.phone);
  const address = buildAddressPayload(input.name, input.zipCode);

  if (email) userData.email = email;
  if (phoneNumber) userData.phone_number = phoneNumber;
  if (address) userData.address = address;

  if (Object.keys(userData).length > 0) {
    win.gtag('set', 'user_data', userData);
  }
}

/**
 * Fires a Google Ads lead conversion event for inline forms that do not redirect to /confirmation.
 */
export function fireGoogleAdsLeadConversion(opts?: {
  orderId?: string | null;
  sendTo?: string;
}): void {
  if (typeof window === 'undefined') return;
  const win = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof win.gtag !== 'function') return;

  win.gtag('event', 'conversion', {
    send_to: opts?.sendTo || 'AW-16746690398',
    ...(opts?.orderId ? { transaction_id: opts.orderId } : {}),
  });
}
