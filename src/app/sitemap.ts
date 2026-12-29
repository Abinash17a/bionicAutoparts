import { MetadataRoute } from 'next';
import { blogs } from './data/blogsData';
import { getAllCategories, getAllActiveInventory } from '@/lib/inventory/inventoryRepository';

const FALLBACK_LAST_MODIFIED = new Date('2026-12-07T00:00:00.000Z');

function parseValidDate(dateStr?: string): Date {
  if (!dateStr) return FALLBACK_LAST_MODIFIED;
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? FALLBACK_LAST_MODIFIED : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.usausedautopart.com';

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
      url: `${baseUrl}/blogs`,
      lastModified: latestBlogDate,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ];

  // Track latest updatedAt per path for category/make/model/year hubs
  const categoryDates = new Map<string, Date>();
  const makeDates = new Map<string, Date>();
  const modelDates = new Map<string, Date>();
  const yearDates = new Map<string, Date>();

  const updateLatest = (map: Map<string, Date>, key: string, date: Date) => {
    const prev = map.get(key);
    if (!prev || date > prev) {
      map.set(key, date);
    }
  };

  inventoryItems.forEach((item) => {
    const d = parseValidDate(item.updatedAt);
    updateLatest(categoryDates, item.categorySlug, d);
    updateLatest(makeDates, `/${item.categorySlug}/${item.makeSlug}`, d);
    updateLatest(modelDates, `/${item.categorySlug}/${item.makeSlug}/${item.modelSlug}`, d);
    updateLatest(yearDates, `/${item.categorySlug}/${item.makeSlug}/${item.modelSlug}/${item.year}`, d);
  });

  // 2. Commercial Category Hubs
  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/${cat.slug}`,
    lastModified: categoryDates.get(cat.slug) || FALLBACK_LAST_MODIFIED,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // 3. Inventory-backed vehicle make routes
  const makeRoutes: MetadataRoute.Sitemap = Array.from(makeDates.entries()).map(([path, lastModified]) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // 4. Inventory-backed vehicle model routes
  const modelRoutes: MetadataRoute.Sitemap = Array.from(modelDates.entries()).map(([path, lastModified]) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // 5. Inventory-backed vehicle year routes
  const yearRoutes: MetadataRoute.Sitemap = Array.from(yearDates.entries()).map(([path, lastModified]) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // 6. Real inventory product pages
  const inventoryProductRoutes: MetadataRoute.Sitemap = inventoryItems.map((item) => ({
    url: `${baseUrl}/parts/${item.id}`,
    lastModified: parseValidDate(item.updatedAt),
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // 7. Verified Blog Guides
  const blogRoutes: MetadataRoute.Sitemap = blogs.map((blog) => ({
    url: `${baseUrl}/blogs/${blog.slug}`,
    lastModified: parseValidDate(blog.lastUpdated || blog.date),
    changeFrequency: 'monthly',
    priority: 0.6,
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
