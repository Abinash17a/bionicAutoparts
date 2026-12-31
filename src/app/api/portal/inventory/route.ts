import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { waitUntil } from '@vercel/functions';
import { doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { requirePortalAuth } from '@/lib/firebase/adminAuth';
import {
  getAllActiveInventory,
  invalidateInventoryCache,
  CATEGORIES,
  InventoryItem,
} from '@/lib/inventory/inventoryRepository';
import { generateAutoSeo } from '@/lib/inventory/autoSeo';
import { notifyIndexNow } from '@/lib/seo/indexNow';
import { INVENTORY_ITEMS } from '@/app/data/inventoryData';

export const dynamic = 'force-dynamic';

function revalidateInventoryPaths(item: {
  id: string;
  categorySlug: string;
  makeSlug: string;
  modelSlug: string;
  year: number;
}) {
  try {
    revalidatePath('/');
    revalidatePath('/parts');
    revalidatePath(`/parts/${item.id}`);
    revalidatePath(`/${item.categorySlug}`);
    revalidatePath(`/${item.categorySlug}/${item.makeSlug}`);
    revalidatePath(`/${item.categorySlug}/${item.makeSlug}/${item.modelSlug}`);
    revalidatePath(`/${item.categorySlug}/${item.makeSlug}/${item.modelSlug}/${item.year}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/api/feeds/google-merchant.xml');
  } catch (err) {
    console.warn('[Portal Inventory] revalidatePath warning:', err);
  }
}

export async function GET(req: NextRequest) {
  const admin = await requirePortalAuth(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
  }

  try {
    invalidateInventoryCache();
    const items = await getAllActiveInventory();
    return NextResponse.json({
      items,
      count: items.length,
      firebaseCount: items.filter((i) => i.source === 'firebase').length,
      staticCount: items.filter((i) => i.source !== 'firebase').length,
    });
  } catch (err: any) {
    console.error('[Portal Inventory GET] Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to load inventory' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await requirePortalAuth(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
  }

  try {
    const body = await req.json();

    const year = Number(body.year);
    const make = String(body.make || '').trim();
    const model = String(body.model || '').trim();
    const partName = String(body.partName || '').trim();
    const price = Number(body.price);
    const categorySlug = (body.categorySlug || 'used-engines') as InventoryItem['categorySlug'];

    if (!year || year < 1950 || year > 2030 || !make || !model || !partName || Number.isNaN(price) || price < 0) {
      return NextResponse.json(
        { error: 'Please fill in valid Year, Make, Model, Part Name, and Price.' },
        { status: 400 }
      );
    }

    const catMeta = CATEGORIES[categorySlug] || CATEGORIES['used-auto-parts'];
    const autoSeo = generateAutoSeo({
      id: body.id ? String(body.id).trim() : undefined,
      partName,
      categorySlug,
      year,
      make,
      model,
      trim: body.trim ? String(body.trim).trim() : undefined,
      engineCode: body.engineCode ? String(body.engineCode).trim() : undefined,
      transmissionCode: body.transmissionCode ? String(body.transmissionCode).trim() : undefined,
      oemPartNumber: body.oemPartNumber ? String(body.oemPartNumber).trim() : undefined,
      interchangeNumber: body.interchangeNumber ? String(body.interchangeNumber).trim() : undefined,
      donorMileage: body.donorMileage ? String(body.donorMileage).trim() : undefined,
      condition: body.condition ? String(body.condition).trim() : undefined,
      warranty: body.warranty ? String(body.warranty).trim() : undefined,
      shipping: body.shipping ? String(body.shipping).trim() : undefined,
      fitmentNotes: body.fitmentNotes ? String(body.fitmentNotes).trim() : undefined,
    });

    const nowIso = new Date().toISOString();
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
      ...(body.trim ? { trim: String(body.trim).trim() } : {}),
      ...(body.engineCode ? { engineCode: String(body.engineCode).trim() } : {}),
      ...(body.transmissionCode ? { transmissionCode: String(body.transmissionCode).trim() } : {}),
      oemPartNumber: String(body.oemPartNumber || 'OEM Verified').trim(),
      interchangeNumber: String(body.interchangeNumber || 'Hollander Verified').trim(),
      donorVehicle:
        String(body.donorVehicle || '').trim() ||
        `${year} ${make} ${model}${body.trim ? ` ${String(body.trim).trim()}` : ''}`,
      donorVin: String(body.donorVin || 'Verified on Request').trim().toUpperCase(),
      donorMileage: String(body.donorMileage || 'Low Mileage Verified').trim(),
      condition: String(body.condition || 'Grade A — Tested OEM').trim(),
      image: String(body.image || '').trim() || catMeta.image || '/cardmpageengine.jpg',
      price,
      priceFormatted: `$${price.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      availability: (body.availability || 'In Stock') as InventoryItem['availability'],
      warranty: String(body.warranty || '6-Month Standard Replacement Warranty').trim(),
      shipping: String(body.shipping || 'Insured Nationwide Freight (3–5 Business Days)').trim(),
      fitmentNotes: autoSeo.fitmentNotes,
      seoTitle: String(body.seoTitle || '').trim() || autoSeo.seoTitle,
      seoDescription: String(body.seoDescription || '').trim() || autoSeo.seoDescription,
      seoKeywords: autoSeo.seoKeywords,
      updatedAt: nowIso,
      source: 'firebase',
    };

    await setDoc(doc(db, 'inventory_parts', itemRecord.id), {
      ...itemRecord,
      deleted: false,
      updatedBy: admin.email || admin.uid,
    });

    invalidateInventoryCache();
    revalidateInventoryPaths(itemRecord);

    // Automatically notify IndexNow (Bing / DuckDuckGo / AI search) in background
    waitUntil(
      notifyIndexNow([
        autoSeo.urls.product,
        autoSeo.urls.make,
        autoSeo.urls.category,
        '/parts',
      ]).catch((err) => console.warn('[Portal Inventory] IndexNow warning:', err))
    );

    return NextResponse.json({
      success: true,
      item: itemRecord,
      seoUrls: autoSeo.urls,
    });
  } catch (err: any) {
    console.error('[Portal Inventory POST] Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to save inventory item' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  return POST(req);
}

export async function DELETE(req: NextRequest) {
  const admin = await requirePortalAuth(req);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = (searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Missing inventory ID' }, { status: 400 });
    }

    const isStatic = INVENTORY_ITEMS.some((i) => i.id.toLowerCase() === id.toLowerCase());
    const docRef = doc(db, 'inventory_parts', id);
    const existingSnap = await getDoc(docRef);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    if (isStatic) {
      // Soft-delete static catalog item via Firestore tombstone so it disappears from live site & sitemap
      await setDoc(
        docRef,
        {
          id,
          deleted: true,
          updatedAt: new Date().toISOString(),
          updatedBy: admin.email || admin.uid,
        },
        { merge: true }
      );
    } else {
      await deleteDoc(docRef);
    }

    invalidateInventoryCache();

    const staticMatch = INVENTORY_ITEMS.find((i) => i.id.toLowerCase() === id.toLowerCase());
    const meta = existingData || staticMatch;
    if (meta) {
      revalidateInventoryPaths({
        id,
        categorySlug: String(meta.categorySlug || 'used-engines'),
        makeSlug: String(meta.makeSlug || ''),
        modelSlug: String(meta.modelSlug || ''),
        year: Number(meta.year) || 2020,
      });
    } else {
      revalidatePath('/');
      revalidatePath('/parts');
      revalidatePath('/sitemap.xml');
    }

    return NextResponse.json({ success: true, id });
  } catch (err: any) {
    console.error('[Portal Inventory DELETE] Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to delete inventory item' },
      { status: 500 }
    );
  }
}
