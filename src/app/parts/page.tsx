import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import PartsHubClient from './PartsHubClient';
import { getAllCategories, getAllActiveInventory } from '@/lib/inventory/inventoryRepository';
import { blogs } from '../data/blogsData';
import { ShieldCheck, Truck, Wrench } from 'lucide-react';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Used Auto Parts by Category | Engines, Transmissions and Body Parts',
  description:
    'Find recycled OEM engines, transmissions, body parts and interior components. Search by vehicle year, make, model or part category with clear fitment, warranty and fast shipping.',
  alternates: {
    canonical: '/parts',
  },
  openGraph: {
    title: 'Used Auto Parts by Category | Engines, Transmissions and Body Parts',
    description:
      'Search our comprehensive catalog of verified recycled OEM auto parts with 6-month warranty and nationwide freight delivery.',
    url: '/parts',
    images: [{ url: '/carouselImages/herosectiono.jpg', alt: 'Used Auto Parts Catalog' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Used Auto Parts by Category | Engines, Transmissions and Body Parts',
    description:
      'Search our comprehensive catalog of verified recycled OEM auto parts with 6-month warranty and nationwide freight delivery.',
    images: ['/carouselImages/herosectiono.jpg'],
  },
};

export default async function PartsPage() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.usausedautopart.com';
  const [categories, inventory] = await Promise.all([
    getAllCategories(),
    getAllActiveInventory(),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Auto Parts Catalog',
            item: `${siteUrl}/parts`,
          },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: 'Used Auto Parts Catalog by Category',
        description: 'Certified recycled OEM auto parts, engines, transmissions, body panels, and cabin parts.',
        url: `${siteUrl}/parts`,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: inventory.length,
          itemListElement: inventory.slice(0, 20).map((item, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: `${item.year} ${item.make} ${item.model} ${item.partName}`,
            url: `${siteUrl}/parts/${item.id}`,
          })),
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Catalog Hero Banner */}
      <section className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30 mb-3">
            Nationwide Salvage & Recycled OEM Inventory
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white mb-4 tracking-tight">
            Commercial Used Auto Parts Catalog
          </h1>
          <p className="text-blue-100 text-base sm:text-lg max-w-3xl mb-6 leading-relaxed">
            Source tested OEM engines, bench-tested transmissions, and original body panels. Every mechanical part is backed by our 6-month replacement warranty and delivered directly to your shop or driveway.
          </p>

          <div className="flex flex-wrap gap-4 text-xs font-medium text-blue-200">
            <span className="flex items-center gap-1.5 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              6-Month Standard Warranty
            </span>
            <span className="flex items-center gap-1.5 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700">
              <Truck className="w-4 h-4 text-emerald-400" />
              Insured Freight Across All 50 States
            </span>
            <span className="flex items-center gap-1.5 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700">
              <Wrench className="w-4 h-4 text-amber-400" />
              Hollander Interchange Compatibility
            </span>
          </div>
        </div>
      </section>

      {/* Main Interactive Hub */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        <PartsHubClient initialCategories={categories} initialInventory={inventory} />

        {/* Server-Rendered Buying Guides Cross-Links for Crawl Depth */}
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">OEM Fitment &amp; Buying Guides</h2>
              <p className="text-xs text-slate-500">
                Verify VIN compatibility, part grades, and Hollander interchange numbers before ordering
              </p>
            </div>
            <Link href="/blogs" className="text-xs font-bold text-blue-600 hover:underline">
              Browse all {blogs.length} guides &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {blogs.slice(0, 6).map((b) => (
              <Link
                key={b.slug}
                href={`/blogs/${b.slug}`}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition-all"
              >
                <div className="text-sm font-bold text-slate-900 line-clamp-2">{b.title}</div>
                <div className="text-[11px] text-blue-700 font-semibold mt-1.5">Read guide &rarr;</div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
