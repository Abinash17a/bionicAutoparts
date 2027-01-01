import { MetadataRoute } from 'next';
import { blogs } from './data/blogsData';
import { getAllCategories, getAllActiveInventory } from '@/lib/inventory/inventoryRepository';
import { TOP_US_MAKES } from '@/lib/seo/topMakesData';
import { TOP_US_MODELS } from '@/lib/seo/topModelsData';

const FALLBACK_LAST_MODIFIED = new Date('2026-12-07T00:00:00.000Z');

function parseValidDate(dateStr?: string): Date {
  if (!dateStr) return FALLBACK_LAST_MODIFIED;
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? FALLBACK_LAST_MODIFIED : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com';

  const [categories, inventoryItems] = await Promise.all([
    getAllCategories(),
    getAllActiveInventory(),
  ]);

  // Determine latest inventory timestamp for hub pages
  const latestInventoryDate = inventoryItems.reduce((latest, item) => {
    const itemDate = parseValidDate(item.updatedAt);
    return itemDate > latest ? itemDate : latest;
  }, FALLBACK_LAST_MODIFIED);

  // Determine latest blog timestamp for /blogs hub
  const latestBlogDate = blogs.reduce((latest, blog) => {
    const blogDate = parseValidDate(blog.lastUpdated || blog.date);
    return blogDate > latest ? blogDate : latest;
  }, FALLBACK_LAST_MODIFIED);

  // 1. Core commercial and informational landing pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: latestInventoryDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/parts`,
      lastModified: latestInventoryDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/car-guide`,
      lastModified: FALLBACK_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about-us`,
      lastModified: FALLBACK_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: FALLBACK_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/refunds`,
      lastModified: FALLBACK_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/buyer-protection`,
      lastModified: latestInventoryDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/blogs`,
      lastModified: latestBlogDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  // Track latest updatedAt AND item counts per path so we only submit deep
  // model/year hubs that have 2+ items (prevents thin 1-item duplicate dilution).
  const categoryDates = new Map<string, Date>();
  const makeDates = new Map<string, Date>();
  const modelMeta = new Map<string, { date: Date; count: number }>();
  const yearMeta = new Map<string, { date: Date; count: number }>();

  const updateDate = (map: Map<string, Date>, key: string, date: Date) => {
    const prev = map.get(key);
    if (!prev || date > prev) map.set(key, date);
  };

  const updateCounted = (map: Map<string, { date: Date; count: number }>, key: string, date: Date) => {
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { date, count: 1 });
    } else {
      map.set(key, { date: date > prev.date ? date : prev.date, count: prev.count + 1 });
    }
  };

  inventoryItems.forEach((item) => {
    const d = parseValidDate(item.updatedAt);
    updateDate(categoryDates, item.categorySlug, d);
    updateDate(makeDates, `/${item.categorySlug}/${item.makeSlug}`, d);
    updateCounted(modelMeta, `/${item.categorySlug}/${item.makeSlug}/${item.modelSlug}`, d);
    updateCounted(yearMeta, `/${item.categorySlug}/${item.makeSlug}/${item.modelSlug}/${item.year}`, d);
  });

  // Ensure all Top 20 US Make hubs for engines & transmissions are indexed
  for (const catSlug of ['used-engines', 'used-transmissions']) {
    for (const topMake of TOP_US_MAKES) {
      const path = `/${catSlug}/${topMake.slug}`;
      if (!makeDates.has(path)) {
        makeDates.set(path, latestInventoryDate);
      }
    }
    for (const topModel of TOP_US_MODELS) {
      const path = `/${catSlug}/${topModel.makeSlug}/${topModel.modelSlug}`;
      if (!modelMeta.has(path)) {
        modelMeta.set(path, { date: latestInventoryDate, count: 2 });
      }
    }
  }

  // 2. Commercial Category Hubs
  const categoryRoutes: MetadataRoute.Sitemap = categories
    .filter((cat) => cat.slug !== 'used-auto-parts')
    .map((cat) => ({
      url: `${baseUrl}/${cat.slug}`,
      lastModified: categoryDates.get(cat.slug) || FALLBACK_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.9,
    }));

  // 3. Inventory-backed vehicle make hubs
  const makeRoutes: MetadataRoute.Sitemap = Array.from(makeDates.entries()).map(([path, lastModified]) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // 4. Deep model & year hubs ONLY when backed by 2+ items (avoids 1-item duplicate wrappers)
  const modelRoutes: MetadataRoute.Sitemap = Array.from(modelMeta.entries())
    .filter(([, meta]) => meta.count >= 2)
    .map(([path, meta]) => ({
      url: `${baseUrl}${path}`,
      lastModified: meta.date,
      changeFrequency: 'weekly',
      priority: 0.75,
    }));

  const yearRoutes: MetadataRoute.Sitemap = Array.from(yearMeta.entries())
    .filter(([, meta]) => meta.count >= 2)
    .map(([path, meta]) => ({
      url: `${baseUrl}${path}`,
      lastModified: meta.date,
      changeFrequency: 'weekly',
      priority: 0.75,
    }));

  // 5. All real inventory product pages (high-value Merchant / Product JSON-LD pages)
  const inventoryProductRoutes: MetadataRoute.Sitemap = inventoryItems.map((item) => ({
    url: `${baseUrl}/parts/${item.id}`,
    lastModified: parseValidDate(item.updatedAt),
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // 6. All verified long-form Blog Guides
  const blogRoutes: MetadataRoute.Sitemap = blogs.map((blog) => ({
    url: `${baseUrl}/blogs/${blog.slug}`,
    lastModified: parseValidDate(blog.lastUpdated || blog.date),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...makeRoutes,
    ...modelRoutes,
    ...yearRoutes,
    ...inventoryProductRoutes,
    ...blogRoutes,
  ];
}
