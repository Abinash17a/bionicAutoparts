import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { waitUntil } from '@vercel/functions';
import { doc, writeBatch } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { requirePortalAuth } from '@/lib/firebase/adminAuth';
import {
  invalidateInventoryCache,
  CATEGORIES,
  InventoryItem,
} from '@/lib/inventory/inventoryRepository';
import { generateAutoSeo } from '@/lib/inventory/autoSeo';
import { notifyIndexNow } from '@/lib/seo/indexNow';

export const dynamic = 'force-dynamic';

const ALLOWED_CATEGORIES = new Set(Object.keys(CATEGORIES));
const ALLOWED_AVAILABILITY = new Set(['In Stock', 'Limited Stock', 'Special Order', 'Out of Stock']);

export async function POST(req: NextRequest) {
  const admin = await requirePortalAuth(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawItems = body?.items;

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return NextResponse.json({ error: 'Provide a non-empty items array.' }, { status: 400 });
    }
    if (rawItems.length > 100) {
      return NextResponse.json({ error: 'Maximum 100 parts per bulk import batch.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    const createdItems: InventoryItem[] = [];
    const errors: string[] = [];
    const indexNowUrls = new Set<string>(['/parts', '/used-engines', '/used-transmissions']);

    rawItems.forEach((raw: Record<string, unknown>, idx: number) => {
      const rowNum = idx + 1;
      const year = Number(raw?.year);
      const make = String(raw?.make || '').trim();
      const model = String(raw?.model || '').trim();
      const partName = String(raw?.partName || '').trim();
      const price = Number(raw?.price);
      const rawCat = String(raw?.categorySlug || 'used-engines').trim().toLowerCase();
      const categorySlug = (
        ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'used-engines'
      ) as InventoryItem['categorySlug'];

      if (
        !year ||
        year < 1950 ||
        year > 2030 ||
        !make ||
        !model ||
        !partName ||
        Number.isNaN(price) ||
        price < 0
      ) {
        errors.push(`Row ${rowNum}: invalid or missing Year, Make, Model, Part Name, or Price.`);
        return;
      }

      const rawAvail = String(raw?.availability || 'In Stock').trim();
      const availability = (
        ALLOWED_AVAILABILITY.has(rawAvail) ? rawAvail : 'In Stock'
      ) as InventoryItem['availability'];

      const catMeta = CATEGORIES[categorySlug] || CATEGORIES['used-auto-parts'];
      const autoSeo = generateAutoSeo({
        id: raw?.id ? String(raw.id).trim() : undefined,
        partName,
        categorySlug,
        year,
        make,
        model,
        trim: raw?.trim ? String(raw.trim).trim() : undefined,
        engineCode: raw?.engineCode ? String(raw.engineCode).trim() : undefined,
        transmissionCode: raw?.transmissionCode ? String(raw.transmissionCode).trim() : undefined,
        oemPartNumber: raw?.oemPartNumber ? String(raw.oemPartNumber).trim() : undefined,
        interchangeNumber: raw?.interchangeNumber ? String(raw.interchangeNumber).trim() : undefined,
        donorMileage: raw?.donorMileage ? String(raw.donorMileage).trim() : undefined,
        condition: raw?.condition ? String(raw.condition).trim() : undefined,
        warranty: raw?.warranty ? String(raw.warranty).trim() : undefined,
        shipping: raw?.shipping ? String(raw.shipping).trim() : undefined,
        fitmentNotes: raw?.fitmentNotes ? String(raw.fitmentNotes).trim() : undefined,
      });

      const itemRecord: InventoryItem = {
        id: autoSeo.id,
        partName,
        categorySlug,
        categoryName: autoSeo.categoryName,
        year,
        make,
        makeSlug: autoSeo.makeSlug,
        model,
        modelSlug: autoSeo.modelSlug,
        ...(raw?.trim ? { trim: String(raw.trim).trim() } : {}),
        ...(raw?.engineCode ? { engineCode: String(raw.engineCode).trim() } : {}),
        ...(raw?.transmissionCode ? { transmissionCode: String(raw.transmissionCode).trim() } : {}),
        oemPartNumber: String(raw?.oemPartNumber || 'OEM Verified').trim(),
        interchangeNumber: String(raw?.interchangeNumber || 'Hollander Verified').trim(),
        donorVehicle:
          String(raw?.donorVehicle || '').trim() ||
          `${year} ${make} ${model}${raw?.trim ? ` ${String(raw.trim).trim()}` : ''}`,
        donorVin: String(raw?.donorVin || 'Verified on Request').trim().toUpperCase(),
        donorMileage: String(raw?.donorMileage || 'Low Mileage Verified').trim(),
        condition: String(raw?.condition || 'Grade A — Tested OEM').trim(),
        image: String(raw?.image || '').trim() || catMeta.image || '/cardmpageengine.jpg',
        price,
        priceFormatted: `$${price.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        availability,
        warranty: String(raw?.warranty || '6-Month Standard Replacement Warranty').trim(),
        shipping: String(raw?.shipping || 'Insured Nationwide Freight (3–5 Business Days)').trim(),
        fitmentNotes: autoSeo.fitmentNotes,
        seoTitle: autoSeo.seoTitle,
        seoDescription: autoSeo.seoDescription,
        seoKeywords: autoSeo.seoKeywords,
        updatedAt: nowIso,
        source: 'firebase',
      };

      batch.set(doc(db, 'inventory_parts', itemRecord.id), {
        ...itemRecord,
        deleted: false,
        updatedBy: admin.email || admin.uid,
      });

      createdItems.push(itemRecord);
      indexNowUrls.add(autoSeo.urls.product);
      indexNowUrls.add(autoSeo.urls.make);
    });

    if (createdItems.length === 0) {
      return NextResponse.json(
        { error: 'No valid rows found to import.', skippedCount: errors.length, errors },
        { status: 400 }
      );
    }

    await batch.commit();
    invalidateInventoryCache();

    try {
      revalidatePath('/');
      revalidatePath('/parts');
      revalidatePath('/used-engines');
      revalidatePath('/used-transmissions');
      revalidatePath('/sitemap.xml');
      revalidatePath('/api/feeds/google-merchant.xml');
    } catch (err) {
      console.warn('[Portal Inventory Bulk] revalidatePath warning:', err);
    }

    waitUntil(
      notifyIndexNow(Array.from(indexNowUrls)).catch((err) =>
        console.warn('[Portal Inventory Bulk] IndexNow warning:', err)
      )
    );

    return NextResponse.json({
      success: true,
      importedCount: createdItems.length,
      skippedCount: errors.length,
      errors,
      items: createdItems,
    });
  } catch (err: any) {
    console.error('[Portal Inventory Bulk POST] Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Bulk import failed' },
      { status: 500 }
    );
  }
}
