// src/lib/inventory/autoSeo.ts
/**
 * Automatic SEO metadata, slug, Stock ID, and structured copy generator
 * for parts added through /portal/inventory.
 * Pure & dependency-free so it runs identically on server APIs and live client preview.
 */

import { CATEGORIES, InventoryItem, toSlug } from '@/app/data/inventoryData';

export interface AutoSeoInput {
  id?: string;
  partName: string;
  categorySlug: InventoryItem['categorySlug'];
  year: number;
  make: string;
  model: string;
  trim?: string;
  engineCode?: string;
  transmissionCode?: string;
  oemPartNumber?: string;
  interchangeNumber?: string;
  donorMileage?: string;
  condition?: string;
  warranty?: string;
  shipping?: string;
  fitmentNotes?: string;
}

export interface AutoSeoOutput {
  id: string;
  categoryName: string;
  makeSlug: string;
  modelSlug: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  fitmentNotes: string;
  urls: {
    product: string;
    yearModel: string;
    model: string;
    make: string;
    category: string;
  };
}

const CATEGORY_CODE_MAP: Record<InventoryItem['categorySlug'], string> = {
  'used-engines': 'ENG',
  'used-transmissions': 'TRN',
  'used-body-parts': 'BDY',
  'used-interior-parts': 'INT',
  'used-auto-parts': 'PRT',
};

function shortCode(value: string, len = 3): string {
  const clean = (value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return (clean.slice(0, len) || 'OEM').padEnd(len, 'X');
}

export function generateStockId(
  year: number,
  make: string,
  model: string,
  categorySlug: InventoryItem['categorySlug']
): string {
  const catCode = CATEGORY_CODE_MAP[categorySlug] || 'PRT';
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `UAP-${year || 'OEM'}-${shortCode(make)}-${shortCode(model)}-${catCode}-${suffix}`;
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 1).replace(/\s+\S*$/, '') + '…';
}

export function generateAutoSeo(input: AutoSeoInput): AutoSeoOutput {
  const category = CATEGORIES[input.categorySlug] || CATEGORIES['used-auto-parts'];
  const categoryName = category?.title || 'Used OEM Auto Parts';
  const makeClean = (input.make || '').trim();
  const modelClean = (input.model || '').trim();
  const partClean = (input.partName || '').trim();
  const yearNum = Number(input.year) || new Date().getFullYear();

  const makeSlug = toSlug(makeClean);
  const modelSlug = toSlug(modelClean);
  const id = (input.id || '').trim() || generateStockId(yearNum, makeClean, modelClean, input.categorySlug);

  // Build concise, keyword-rich SEO Title (root layout template appends " | USA Used Auto Parts")
  const rawTitle = `${yearNum} ${makeClean} ${modelClean} ${partClean} | Used OEM ${id}`;
  const seoTitle =
    rawTitle.length <= 68
      ? rawTitle
      : truncateText(`${yearNum} ${makeClean} ${modelClean} ${partClean} | Used OEM`, 68);

  // Build high-CTR meta description (~150-160 chars)
  const descParts: string[] = [
    `Buy genuine recycled OEM ${yearNum} ${makeClean} ${modelClean} ${partClean}.`,
  ];
  if (input.donorMileage) descParts.push(`${input.donorMileage} verified mileage.`);
  if (input.interchangeNumber) descParts.push(`Hollander #${input.interchangeNumber}.`);
  if (input.oemPartNumber) descParts.push(`OEM ${input.oemPartNumber}.`);
  descParts.push(
    `${input.condition || 'Grade A tested'} with ${input.warranty ? 'warranty' : '6-month warranty'} & nationwide US freight.`
  );
  const seoDescription = truncateText(descParts.join(' '), 160);

  // Targeted long-tail keywords
  const keywordSet = new Set<string>(
    [
      `${yearNum} ${makeClean} ${modelClean} ${partClean}`.toLowerCase(),
      `used ${yearNum} ${makeClean} ${modelClean} ${partClean}`.toLowerCase(),
      `${makeClean} ${modelClean} recycled oem ${category?.shortTitle || 'parts'}`.toLowerCase(),
      input.engineCode ? `${yearNum} ${makeClean} ${modelClean} ${input.engineCode}`.toLowerCase() : '',
      input.transmissionCode ? `${yearNum} ${makeClean} ${modelClean} ${input.transmissionCode}`.toLowerCase() : '',
      input.oemPartNumber ? `oem ${input.oemPartNumber}`.toLowerCase() : '',
      input.interchangeNumber ? `hollander ${input.interchangeNumber}`.toLowerCase() : '',
      'usa used auto parts',
    ].filter(Boolean)
  );

  // Auto-generate rich fitment notes if user didn't write custom copy
  const defaultFitment = [
    `Direct factory OEM replacement ${partClean} removed from a clean ${yearNum} ${makeClean} ${modelClean}${input.trim ? ` (${input.trim})` : ''} donor vehicle`,
    input.donorMileage ? `with ${input.donorMileage} verified mileage.` : '.',
    input.engineCode ? `Engine specification: ${input.engineCode}.` : '',
    input.transmissionCode ? `Transmission specification: ${input.transmissionCode}.` : '',
    input.interchangeNumber || input.oemPartNumber
      ? `Interchange reference: ${[
          input.interchangeNumber ? `Hollander #${input.interchangeNumber}` : '',
          input.oemPartNumber ? `OEM #${input.oemPartNumber}` : '',
        ]
          .filter(Boolean)
          .join(' / ')}.`
      : '',
    'Inspected prior to dispatch and backed by our 6-month replacement warranty and insured nationwide freight delivery. Please verify VIN compatibility with our parts desk before ordering.',
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+\./g, '.');

  const fitmentNotes = (input.fitmentNotes || '').trim() || defaultFitment;

  return {
    id,
    categoryName,
    makeSlug,
    modelSlug,
    seoTitle,
    seoDescription,
    seoKeywords: Array.from(keywordSet),
    fitmentNotes,
    urls: {
      product: `/parts/${id}`,
      yearModel: `/${input.categorySlug}/${makeSlug}/${modelSlug}/${yearNum}`,
      model: `/${input.categorySlug}/${makeSlug}/${modelSlug}`,
      make: `/${input.categorySlug}/${makeSlug}`,
      category: `/${input.categorySlug}`,
    },
  };
}
