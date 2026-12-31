// src/app/api/feeds/google-merchant.xml/route.ts
import { NextResponse } from 'next/server';
import { getAllActiveInventory } from '@/lib/inventory/inventoryRepository';

export const revalidate = 3600;

function escapeXml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(baseUrl: string, rawPath?: string): string {
  if (!rawPath) return `${baseUrl}/cardmpageengine.jpg`;
  if (/^https?:\/\//i.test(rawPath)) return rawPath;
  const normalized = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return `${baseUrl}${normalized}`;
}

function mapAvailability(status?: string): string {
  const s = (status || '').toLowerCase();
  if (s.includes('out') || s.includes('sold')) return 'out_of_stock';
  return 'in_stock';
}

function getGoogleProductCategory(categorySlug?: string): string {
  switch (categorySlug) {
    case 'used-engines':
      return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Engine Parts';
    case 'used-transmissions':
      return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Transmission & Drivetrain Parts';
    case 'used-body-parts':
      return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Frame & Body Parts';
    case 'used-electrical-parts':
      return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Electronics';
    case 'used-brakes-wheels':
      return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Braking';
    case 'used-steering-suspension':
      return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts > Motor Vehicle Suspension Parts';
    default:
      return 'Vehicles & Parts > Vehicle Parts & Accessories > Motor Vehicle Parts';
  }
}

export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com').replace(
    /\/+$/,
    ''
  );
  const items = await getAllActiveInventory();

  const feedItems = items
    .filter((item) => item && item.id && item.partName && Number(item.price) > 0)
    .map((item) => {
      const title = `${item.year} ${item.make} ${item.model} ${item.partName} - Used OEM`.slice(
        0,
        150
      );
      const descriptionParts = [
        `Genuine recycled OEM ${item.year} ${item.make} ${item.model} ${item.partName}.`,
        item.condition ? `Condition: ${item.condition}.` : '',
        item.donorMileage ? `Donor Mileage: ${item.donorMileage}.` : '',
        item.oemPartNumber ? `OEM #: ${item.oemPartNumber}.` : '',
        item.interchangeNumber ? `Hollander Interchange: ${item.interchangeNumber}.` : '',
        item.warranty ? `Warranty: ${item.warranty}.` : '',
        item.shipping ? `Shipping: ${item.shipping}.` : '',
        item.fitmentNotes || '',
      ]
        .filter(Boolean)
        .join(' ')
        .slice(0, 4900);

      const link = `${baseUrl}/parts/${encodeURIComponent(item.id)}`;
      const imageLink = toAbsoluteUrl(baseUrl, item.image);
      const price = `${Number(item.price).toFixed(2)} USD`;
      const availability = mapAvailability(item.availability);
      const mpn =
        item.oemPartNumber && !/verified/i.test(item.oemPartNumber)
          ? item.oemPartNumber
          : item.interchangeNumber && !/verified/i.test(item.interchangeNumber)
          ? item.interchangeNumber
          : item.id;

      return `    <item>
      <g:id>${escapeXml(item.id)}</g:id>
      <g:title>${escapeXml(title)}</g:title>
      <g:description>${escapeXml(descriptionParts)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${price}</g:price>
      <g:condition>used</g:condition>
      <g:brand>${escapeXml(item.make || 'OEM')}</g:brand>
      <g:mpn>${escapeXml(mpn)}</g:mpn>
      <g:identifier_exists>false</g:identifier_exists>
      <g:google_product_category>${escapeXml(getGoogleProductCategory(item.categorySlug))}</g:google_product_category>
      <g:product_type>${escapeXml(item.categoryName || 'Used Auto Parts')}</g:product_type>
      <g:custom_label_0>${escapeXml(item.categorySlug || 'used-auto-parts')}</g:custom_label_0>
      <g:custom_label_1>${escapeXml(item.make || '')}</g:custom_label_1>
      <g:custom_label_2>${escapeXml(String(item.year || ''))}</g:custom_label_2>
      <g:shipping>
        <g:country>US</g:country>
        <g:service>Insured Nationwide Freight</g:service>
        <g:price>0.00 USD</g:price>
      </g:shipping>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>USA Used Auto Parts — Certified Recycled OEM Inventory</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>Live inventory feed of tested recycled OEM engines, transmissions, and auto parts from USA Used Auto Parts.</description>
${feedItems}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
