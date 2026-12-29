// src/lib/inventory/inventoryRepository.ts
/**
 * Inventory Repository Abstraction Layer
 *
 * Acts as the single source of truth for inventory and taxonomy queries across all
 * commercial routes, product pages, sitemaps, and search components.
 *
 * Production-ready: Interfaces directly with Supabase PostgreSQL database
 * while maintaining graceful fallback to verified in-memory dataset during build/offline times.
 */

import {
  INVENTORY_ITEMS,
  CATEGORIES,
  InventoryItem,
  CategoryMeta,
  mapPartToCategorySlug,
  toSlug,
  formatSlugToName,
  isValidCategorySlug as rawIsValidCategorySlug,
} from '../../app/data/inventoryData';
import { supabaseAdmin } from '../supabase/admin';
import { db } from '../../app/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';

export type { InventoryItem, CategoryMeta };
export { mapPartToCategorySlug, toSlug, formatSlugToName };
export { CATEGORIES };

// Short-lived in-memory cache for Firestore inventory reads (invalidated immediately on portal writes)
interface FirebaseInventoryCache {
  items: InventoryItem[];
  deletedIds: Set<string>;
  fetchedAt: number;
}
let firebaseInventoryCache: FirebaseInventoryCache | null = null;
const FIREBASE_CACHE_TTL_MS = 15_000;

export function invalidateInventoryCache(): void {
  firebaseInventoryCache = null;
}

function normalizeFirebasePartDoc(docId: string, data: Record<string, any>): InventoryItem {
  const priceNum = Number(data.price) || 0;
  const categorySlug = (data.categorySlug || 'used-auto-parts') as InventoryItem['categorySlug'];
  const catMeta = CATEGORIES[categorySlug] || CATEGORIES['used-auto-parts'];
  const make = String(data.make || '').trim();
  const model = String(data.model || '').trim();

  let updatedAtIso: string | undefined;
  if (typeof data.updatedAt === 'string') {
    updatedAtIso = data.updatedAt;
  } else if (data.updatedAt?.toDate) {
    updatedAtIso = data.updatedAt.toDate().toISOString();
  } else if (data.updatedAt?.seconds) {
    updatedAtIso = new Date(data.updatedAt.seconds * 1000).toISOString();
  }

  return {
    id: String(data.id || docId).trim(),
    partName: String(data.partName || '').trim(),
    categorySlug,
    categoryName: String(data.categoryName || catMeta?.title || 'Used Auto Parts'),
    year: Number(data.year) || 0,
    make,
    makeSlug: String(data.makeSlug || toSlug(make)),
    model,
    modelSlug: String(data.modelSlug || toSlug(model)),
    trim: data.trim ? String(data.trim) : undefined,
    engineCode: data.engineCode ? String(data.engineCode) : undefined,
    transmissionCode: data.transmissionCode ? String(data.transmissionCode) : undefined,
    oemPartNumber: String(data.oemPartNumber || 'OEM Verified'),
    interchangeNumber: String(data.interchangeNumber || 'Hollander Verified'),
    donorVehicle: String(data.donorVehicle || `${data.year || ''} ${make} ${model}`.trim()),
    donorVin: String(data.donorVin || 'Verified on Request'),
    donorMileage: String(data.donorMileage || 'Low Mileage Verified'),
    condition: String(data.condition || 'Grade A — Tested OEM'),
    image: String(data.image || catMeta?.image || '/cardmpageengine.jpg'),
    price: priceNum,
    priceFormatted:
      data.priceFormatted ||
      `$${priceNum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    availability: (data.availability || 'In Stock') as InventoryItem['availability'],
    warranty: String(data.warranty || '6-Month Standard Replacement Warranty'),
    shipping: String(data.shipping || 'Insured Nationwide Freight (3–5 Business Days)'),
    fitmentNotes: String(data.fitmentNotes || ''),
    updatedAt: updatedAtIso,
    seoTitle: data.seoTitle ? String(data.seoTitle) : undefined,
    seoDescription: data.seoDescription ? String(data.seoDescription) : undefined,
    seoKeywords: Array.isArray(data.seoKeywords) ? data.seoKeywords.map(String) : undefined,
    source: 'firebase',
  };
}

async function fetchFirebaseInventory(): Promise<{ items: InventoryItem[]; deletedIds: Set<string> }> {
  if (
    firebaseInventoryCache &&
    Date.now() - firebaseInventoryCache.fetchedAt < FIREBASE_CACHE_TTL_MS
  ) {
    return {
      items: firebaseInventoryCache.items,
      deletedIds: firebaseInventoryCache.deletedIds,
    };
  }

  try {
    const snap = await getDocs(collection(db, 'inventory_parts'));
    const items: InventoryItem[] = [];
    const deletedIds = new Set<string>();

    snap.docs.forEach((docSnap) => {
      const data = docSnap.data();
      const id = String(data.id || docSnap.id).trim();
      if (data.deleted === true) {
        deletedIds.add(id.toLowerCase());
        return;
      }
      if (!data.partName || !data.make || !data.model) return;
      items.push(normalizeFirebasePartDoc(docSnap.id, data));
    });

    // Newest portal additions first
    items.sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return tb - ta;
    });

    firebaseInventoryCache = {
      items,
      deletedIds,
      fetchedAt: Date.now(),
    };
    return { items, deletedIds };
  } catch (err) {
    console.warn('[InventoryRepository] Firebase inventory_parts fetch skipped:', err);
    return { items: [], deletedIds: new Set() };
  }
}

async function getMergedFallbackInventory(): Promise<InventoryItem[]> {
  const { items: fbItems, deletedIds } = await fetchFirebaseInventory();
  const seen = new Set<string>();
  const merged: InventoryItem[] = [];

  for (const item of fbItems) {
    const key = item.id.toLowerCase();
    if (!seen.has(key) && !deletedIds.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }

  for (const staticItem of INVENTORY_ITEMS) {
    const key = staticItem.id.toLowerCase();
    if (!seen.has(key) && !deletedIds.has(key)) {
      seen.add(key);
      merged.push({ ...staticItem, source: 'static' });
    }
  }

  return merged;
}

/**
 * Provenance of an inventory lookup result.
 * Allows callers to distinguish authoritative remote data from static fallback.
 */
export type InventoryProvenance =
  | 'remote_authoritative'      // Remote query succeeded with rows
  | 'remote_authoritative_empty' // Remote query succeeded with zero rows
  | 'remote_missing_credentials' // Supabase credentials not configured
  | 'remote_failure'            // Remote query threw/failed
  | 'static_fallback'           // Static data returned with rows
  | 'static_fallback_empty';    // Static data returned with zero rows

/**
 * Structured result of an inventory lookup with full provenance.
 */
export interface InventoryResult<T = InventoryItem[]> {
  items: T;
  provenance: InventoryProvenance;
  error?: string;
  remoteAttempted: boolean;
  remoteSucceeded: boolean;
  itemCount: number;
}

/**
 * Checks if Supabase is configured and available.
 */
function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export interface Make {
  slug: string;
  name: string;
  logo?: string;
}

export interface Model {
  slug: string;
  name: string;
}

export interface VehicleCombination {
  categorySlug: string;
  makeSlug: string;
  make: string;
  modelSlug: string;
  model: string;
  year: number;
  id: string;
}

const PART_SELECT_QUERY = `
  id,
  category_slug,
  donor_vehicle_id,
  part_name,
  condition,
  price,
  currency,
  availability,
  warranty,
  shipping,
  fitment_notes,
  primary_image_url,
  created_at,
  updated_at,
  categories (
    slug,
    title,
    short_title
  ),
  donor_vehicles (
    id,
    vin,
    vehicle_summary,
    mileage_miles,
    mileage_formatted,
    run_condition
  ),
  part_interchanges (
    interchange_type,
    interchange_number
  ),
  part_images (
    image_url,
    alt_text,
    display_order
  ),
  part_fitments (
    year_start,
    year_end,
    notes,
    vehicles (
      id,
      year,
      trim,
      engine_code,
      transmission_code,
      models (
        id,
        slug,
        name,
        makes (
          id,
          slug,
          name,
          logo_url
        )
      )
    )
  )
`;

function mapPartRowToInventoryItem(row: any): InventoryItem {
  const fitment = row.part_fitments?.[0];
  const vehicle = fitment?.vehicles;
  const model = vehicle?.models;
  const make = model?.makes;
  const donor = row.donor_vehicles;
  const hollander = (row.part_interchanges || []).find((i: any) => i.interchange_type === 'Hollander')?.interchange_number || '';
  const oem = (row.part_interchanges || []).find((i: any) => i.interchange_type === 'OEM')?.interchange_number || '';

  const priceNum = Number(row.price) || 0;
  return {
    id: row.id,
    partName: row.part_name,
    categorySlug: row.category_slug,
    categoryName: row.categories?.title || row.category_slug,
    year: vehicle?.year || 0,
    make: make?.name || '',
    makeSlug: make?.slug || '',
    model: model?.name || '',
    modelSlug: model?.slug || '',
    trim: vehicle?.trim || undefined,
    engineCode: vehicle?.engine_code || undefined,
    transmissionCode: vehicle?.transmission_code || undefined,
    oemPartNumber: oem,
    interchangeNumber: hollander,
    donorVehicle: donor?.vehicle_summary || '',
    donorVin: donor?.vin || '',
    donorMileage: donor?.mileage_formatted || '',
    condition: row.condition || 'Used OEM',
    image: row.primary_image_url || '',
    price: priceNum,
    priceFormatted: `$${priceNum.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    availability: row.availability || 'In Stock',
    warranty: row.warranty || '',
    shipping: row.shipping || '',
    fitmentNotes: row.fitment_notes || '',
    updatedAt: row.updated_at || row.created_at || undefined,
  };
}

/**
 * Retrieve an individual inventory item by its unique stock ID.
 * Returns a structured result with provenance information.
 */
export async function getInventoryById(id: string): Promise<InventoryResult<InventoryItem | null>> {
  if (!id) {
    return {
      items: null,
      provenance: 'static_fallback_empty',
      remoteAttempted: false,
      remoteSucceeded: false,
      itemCount: 0,
    };
  }

  const remoteConfigured = isSupabaseConfigured();
  let remoteAttempted = false;
  let remoteError: string | undefined;

  if (remoteConfigured) {
    remoteAttempted = true;
    try {
      const { data, error } = await supabaseAdmin
        .from('parts')
        .select(PART_SELECT_QUERY)
        .eq('id', id.trim())
        .maybeSingle();

      if (!error && data) {
        return {
          items: mapPartRowToInventoryItem(data),
          provenance: 'remote_authoritative',
          remoteAttempted: true,
          remoteSucceeded: true,
          itemCount: 1,
        };
      }
      // data is null - remote succeeded but no matching row
      return {
        items: null,
        provenance: 'remote_authoritative_empty',
        remoteAttempted: true,
        remoteSucceeded: true,
        itemCount: 0,
      };
    } catch (err) {
      remoteError = err instanceof Error ? err.message : 'Unknown error';
      console.warn('Supabase getInventoryById error:', err);
      // Fall through to static fallback
    }
  }

  // Merged Firebase + static catalog
  const allItems = await getMergedFallbackInventory();
  const item = allItems.find((entry) => entry.id.toLowerCase() === id.trim().toLowerCase());
  const found = item ? { ...item } : null;

  return {
    items: found,
    provenance: found?.source === 'firebase' ? 'remote_authoritative' : found ? 'static_fallback' : 'static_fallback_empty',
    error: remoteConfigured ? remoteError : undefined,
    remoteAttempted,
    remoteSucceeded: found?.source === 'firebase',
    itemCount: found ? 1 : 0,
  };
}

/**
 * Retrieve all active inventory items within a category.
 * Returns a structured result with provenance information.
 */
export async function getInventoryByCategory(categorySlug: string): Promise<InventoryResult<InventoryItem[]>> {
  if (!categorySlug) {
    return {
      items: [],
      provenance: 'static_fallback_empty',
      remoteAttempted: false,
      remoteSucceeded: false,
      itemCount: 0,
    };
  }

  const remoteConfigured = isSupabaseConfigured();
  let remoteAttempted = false;
  let remoteError: string | undefined;

  if (remoteConfigured) {
    remoteAttempted = true;
    try {
      let query = supabaseAdmin.from('parts').select(PART_SELECT_QUERY);
      if (categorySlug !== 'used-auto-parts') {
        query = query.eq('category_slug', categorySlug);
      }

      const { data, error } = await query;
      if (!error && data) {
        const items = data.map(mapPartRowToInventoryItem);
        const provenance = items.length > 0 ? 'remote_authoritative' : 'remote_authoritative_empty';

        return {
          items,
          provenance,
          remoteAttempted: true,
          remoteSucceeded: true,
          itemCount: items.length,
        };
      }
      // data is null or empty - remote succeeded but no matching rows
      return {
        items: [],
        provenance: 'remote_authoritative_empty',
        remoteAttempted: true,
        remoteSucceeded: true,
        itemCount: 0,
      };
    } catch (err) {
      remoteError = err instanceof Error ? err.message : 'Unknown error';
      console.warn('Supabase getInventoryByCategory error:', err);
      // Fall through to static fallback
    }
  }

  // Merged Firebase + static catalog
  const allItems = await getMergedFallbackInventory();
  const fallbackItems = categorySlug === 'used-auto-parts'
    ? allItems
    : allItems.filter((item) => item.categorySlug === categorySlug).map((i) => ({ ...i }));

  const provenance = fallbackItems.length > 0
    ? 'static_fallback'
    : 'static_fallback_empty';

  return {
    items: fallbackItems,
    provenance,
    error: remoteConfigured ? remoteError : undefined,
    remoteAttempted,
    remoteSucceeded: false,
    itemCount: fallbackItems.length,
  };
}

/**
 * Retrieve inventory filtered by vehicle hierarchy (category, make, model, year).
 * Any filter can be applied progressively.
 * Returns a structured result with provenance information.
 */
export async function getInventoryByVehicle(
  categorySlug: string,
  makeSlug: string,
  modelSlug?: string,
  year?: number | string
): Promise<InventoryResult<InventoryItem[]>> {
  if (!categorySlug || !makeSlug) {
    return {
      items: [],
      provenance: 'static_fallback_empty',
      remoteAttempted: false,
      remoteSucceeded: false,
      itemCount: 0,
    };
  }

  const targetCategory = categorySlug.toLowerCase();
  const targetMake = makeSlug.toLowerCase();
  const targetModel = modelSlug ? modelSlug.toLowerCase() : undefined;
  const targetYear = year !== undefined && year !== null && year !== '' ? String(year) : undefined;

  const remoteConfigured = isSupabaseConfigured();
  let remoteAttempted = false;
  let remoteError: string | undefined;

  if (remoteConfigured) {
    remoteAttempted = true;
    try {
      let query = supabaseAdmin.from('parts').select(PART_SELECT_QUERY);
      if (targetCategory !== 'used-auto-parts') {
        query = query.eq('category_slug', targetCategory);
      }

      const { data, error } = await query;
      if (!error && data) {
        const items = data.map(mapPartRowToInventoryItem);
        const filtered = items.filter((item) => {
          const makeMatches = item.makeSlug.toLowerCase() === targetMake;
          const modelMatches = !targetModel || item.modelSlug.toLowerCase() === targetModel;
          const yearMatches = !targetYear || String(item.year) === targetYear;
          return makeMatches && modelMatches && yearMatches;
        });

        const provenance = filtered.length > 0
          ? 'remote_authoritative'
          : 'remote_authoritative_empty';

        return {
          items: filtered,
          provenance,
          remoteAttempted: true,
          remoteSucceeded: true,
          itemCount: filtered.length,
        };
      }
      // data is null or empty - remote succeeded but no matching rows
      return {
        items: [],
        provenance: 'remote_authoritative_empty',
        remoteAttempted: true,
        remoteSucceeded: true,
        itemCount: 0,
      };
    } catch (err) {
      remoteError = err instanceof Error ? err.message : 'Unknown error';
      console.warn('Supabase getInventoryByVehicle error:', err);
      // Fall through to static fallback
    }
  }

  // Merged Firebase + static catalog
  const allItems = await getMergedFallbackInventory();
  const fallbackItems = allItems.filter((item) => {
    const categoryMatches = targetCategory === 'used-auto-parts' || item.categorySlug === targetCategory;
    const makeMatches = item.makeSlug.toLowerCase() === targetMake;
    const modelMatches = !targetModel || item.modelSlug.toLowerCase() === targetModel;
    const yearMatches = !targetYear || String(item.year) === targetYear;
    return categoryMatches && makeMatches && modelMatches && yearMatches;
  }).map((i) => ({ ...i }));

  const provenance = fallbackItems.length > 0
    ? 'static_fallback'
    : 'static_fallback_empty';

  return {
    items: fallbackItems,
    provenance,
    error: remoteConfigured ? remoteError : undefined,
    remoteAttempted,
    remoteSucceeded: false,
    itemCount: fallbackItems.length,
  };
}

/**
 * Retrieve distinct makes that have in-stock inventory for a specific category.
 */
export async function getActiveMakes(categorySlug: string): Promise<Make[]> {
  if (!categorySlug) return [];

  const result = await getInventoryByCategory(categorySlug);
  const items = result.items || [];
  const makesMap = new Map<string, Make>();
  for (const item of items) {
    if (!makesMap.has(item.makeSlug)) {
      makesMap.set(item.makeSlug, {
        slug: item.makeSlug,
        name: item.make,
      });
    }
  }

  return Array.from(makesMap.values());
}

/**
 * Retrieve distinct models for a make that have in-stock inventory for a category.
 */
export async function getActiveModels(categorySlug: string, makeSlug: string): Promise<Model[]> {
  if (!categorySlug || !makeSlug) return [];

  const result = await getInventoryByCategory(categorySlug);
  const items = result.items || [];
  const targetMake = makeSlug.toLowerCase();

  const modelsMap = new Map<string, Model>();
  for (const item of items) {
    if (item.makeSlug.toLowerCase() === targetMake) {
      if (!modelsMap.has(item.modelSlug)) {
        modelsMap.set(item.modelSlug, {
          slug: item.modelSlug,
          name: item.model,
        });
      }
    }
  }

  return Array.from(modelsMap.values());
}

/**
 * Retrieve distinct model years available for a specific category, make, and model.
 * Returned in descending chronological order.
 */
export async function getActiveYears(
  categorySlug: string,
  makeSlug: string,
  modelSlug: string
): Promise<number[]> {
  if (!categorySlug || !makeSlug || !modelSlug) return [];

  const result = await getInventoryByCategory(categorySlug);
  const items = result.items || [];
  const targetMake = makeSlug.toLowerCase();
  const targetModel = modelSlug.toLowerCase();

  const yearsSet = new Set<number>();
  for (const item of items) {
    if (item.makeSlug.toLowerCase() === targetMake && item.modelSlug.toLowerCase() === targetModel) {
      yearsSet.add(item.year);
    }
  }

  return Array.from(yearsSet).sort((a, b) => b - a);
}

/**
 * Retrieve related parts for the same vehicle in different component categories.
 * For example: showing transmissions or body parts when browsing a Camry engine.
 */
export async function getRelatedInventory(
  makeSlug: string,
  modelSlug: string,
  year: number | string,
  excludeCategorySlug?: string
): Promise<InventoryItem[]> {
  if (!makeSlug || !modelSlug || !year) return [];

  const targetMake = makeSlug.toLowerCase();
  const targetModel = modelSlug.toLowerCase();
  const targetYear = String(year);
  const targetExcludeCategory = excludeCategorySlug ? excludeCategorySlug.toLowerCase() : undefined;

  const items = await getAllActiveInventory();
  return items.filter((item) => {
    const makeMatches = item.makeSlug.toLowerCase() === targetMake;
    const modelMatches = item.modelSlug.toLowerCase() === targetModel;
    const yearMatches = String(item.year) === targetYear;
    const categoryNotExcluded = !targetExcludeCategory || item.categorySlug !== targetExcludeCategory;
    return makeMatches && modelMatches && yearMatches && categoryNotExcluded;
  });
}

/**
 * Retrieve other parts from the same automaker (make).
 * Used on PDP to display alternative/related inventory.
 */
export async function getRelatedInventoryByMake(
  makeSlug: string,
  excludeId?: string,
  limit: number = 3
): Promise<InventoryItem[]> {
  if (!makeSlug) return [];
  const targetMake = makeSlug.toLowerCase();
  const items = await getAllActiveInventory();

  return items
    .filter((other) => (!excludeId || other.id.toLowerCase() !== excludeId.toLowerCase()) && other.makeSlug.toLowerCase() === targetMake)
    .slice(0, limit);
}

/**
 * Retrieve all categories metadata.
 */
export async function getAllCategories(): Promise<CategoryMeta[]> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    try {
      const { data, error } = await supabaseAdmin.from('categories').select('*');
      if (!error && data && data.length > 0) {
        return data.map((cat: any) => ({
          slug: cat.slug,
          title: cat.title,
          shortTitle: cat.short_title,
          metaTitle: cat.meta_title,
          metaDescription: cat.meta_description,
          heroDescription: cat.hero_description,
          iconName: CATEGORIES[cat.slug]?.iconName || 'FaTools',
          image: cat.image_url || CATEGORIES[cat.slug]?.image || '',
          warrantySummary: cat.warranty_summary,
          inspectionDetails: Array.isArray(cat.inspection_details) ? cat.inspection_details : [],
        }));
      }
    } catch (err) {
      console.warn('Supabase getAllCategories fallback:', err);
    }
  }

  return Object.values(CATEGORIES);
}

/**
 * Retrieve category metadata by category slug.
 * Returns null if slug is not a recognized category.
 */
export async function getCategoryBySlug(categorySlug: string): Promise<CategoryMeta | null> {
  if (!categorySlug || !rawIsValidCategorySlug(categorySlug)) return null;

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    try {
      const { data, error } = await supabaseAdmin
        .from('categories')
        .select('*')
        .eq('slug', categorySlug)
        .maybeSingle();

      if (!error && data) {
        return {
          slug: data.slug,
          title: data.title,
          shortTitle: data.short_title,
          metaTitle: data.meta_title,
          metaDescription: data.meta_description,
          heroDescription: data.hero_description,
          iconName: CATEGORIES[data.slug]?.iconName || 'FaTools',
          image: data.image_url || CATEGORIES[data.slug]?.image || '',
          warrantySummary: data.warranty_summary,
          inspectionDetails: Array.isArray(data.inspection_details) ? data.inspection_details : [],
        };
      }
    } catch (err) {
      console.warn('Supabase getCategoryBySlug fallback:', err);
    }
  }

  return CATEGORIES[categorySlug] || null;
}

/**
 * Validate whether a string is a valid commercial category slug.
 */
export function isValidCategorySlug(slug: string): slug is CategoryMeta['slug'] {
  return rawIsValidCategorySlug(slug);
}

/**
 * Retrieve all currently active inventory units.
 */
export async function getAllActiveInventory(): Promise<InventoryItem[]> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    try {
      const { data, error } = await supabaseAdmin.from('parts').select(PART_SELECT_QUERY);
      if (!error && data && data.length > 0) {
        return data.map(mapPartRowToInventoryItem);
      }
    } catch (err) {
      console.warn('Supabase getAllActiveInventory fallback:', err);
    }
  }

  return getMergedFallbackInventory();
}

/**
 * Retrieve distinct vehicle combinations backed by real inventory.
 * Used for dynamic sitemap indexing and selective crawlability.
 */
export async function getIndexedVehicleCombinations(): Promise<VehicleCombination[]> {
  const items = await getAllActiveInventory();
  return items.map((item) => ({
    categorySlug: item.categorySlug,
    makeSlug: item.makeSlug,
    make: item.make,
    modelSlug: item.modelSlug,
    model: item.model,
    year: item.year,
    id: item.id,
  }));
}
