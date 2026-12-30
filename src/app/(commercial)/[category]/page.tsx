import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  getCategoryBySlug,
  getActiveMakes,
  getInventoryByCategory,
  CATEGORIES,
} from '@/lib/inventory/inventoryRepository';
import {
  TOP_US_MAKES,
  MAKE_HUB_ELIGIBLE_CATEGORIES,
} from '@/lib/seo/topMakesData';
import InventoryCard from '../../components/InventoryCard';
import VehicleQuoteBox from '../../components/VehicleQuoteBox';
import HowItWorksTrust from '../../components/HowItWorksTrust';
import { ShieldCheck, Truck, Wrench, CheckCircle2, ChevronRight, Phone } from 'lucide-react';

export const revalidate = 3600;

interface CategoryPageProps {
  params: { category: string };
}

export function generateStaticParams() {
  return Object.keys(CATEGORIES).map((category) => ({ category }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  return {
    title: category.metaTitle,
    description: category.metaDescription,
    alternates: {
      canonical: `/${category.slug}`,
    },
    openGraph: {
      title: category.metaTitle,
      description: category.metaDescription,
      url: `/${category.slug}`,
      images: [{ url: category.image, alt: category.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: category.metaTitle,
      description: category.metaDescription,
      images: [category.image],
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const [availableMakes, inventoryResult] = await Promise.all([
    getActiveMakes(category.slug),
    getInventoryByCategory(category.slug),
  ]);

  const inStockItems = inventoryResult.items;
  const inStockMakeSlugs = new Set(availableMakes.map((m) => m.slug.toLowerCase()));

  // Merge active inventory makes with Top 20 US Makes for engine/transmission hubs
  const mergedMakes: { slug: string; name: string; inStock: boolean }[] = [];
  const seenMakeSlugs = new Set<string>();

  for (const m of availableMakes) {
    const slug = m.slug.toLowerCase();
    if (!seenMakeSlugs.has(slug)) {
      seenMakeSlugs.add(slug);
      mergedMakes.push({ slug, name: m.name, inStock: true });
    }
  }

  if (MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug)) {
    for (const topMake of TOP_US_MAKES) {
      if (!seenMakeSlugs.has(topMake.slug)) {
        seenMakeSlugs.add(topMake.slug);
        mergedMakes.push({
          slug: topMake.slug,
          name: topMake.name,
          inStock: inStockMakeSlugs.has(topMake.slug),
        });
      }
    }
  }

  mergedMakes.sort((a, b) => a.name.localeCompare(b.name));

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com';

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
            name: category.title,
            item: `${siteUrl}/${category.slug}`,
          },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: category.title,
        description: category.metaDescription,
        url: `${siteUrl}/${category.slug}`,
        ...(inStockItems.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: inStockItems.length,
                itemListElement: inStockItems.slice(0, 12).map((item, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: `${item.year} ${item.make} ${item.model} ${item.partName}`,
                  url: `${siteUrl}/parts/${item.id}`,
                })),
              },
            }
          : {}),
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `What warranty comes with ${category.title.toLowerCase()}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: category.warrantySummary,
            },
          },
          {
            '@type': 'Question',
            name: `How are your ${category.shortTitle.toLowerCase()} inspected before shipping?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: category.inspectionDetails.join('. ') + '.',
            },
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200 py-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-slate-500">
          <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">{category.shortTitle}</span>
        </div>
      </div>

      {/* Above-the-Fold Category Hero with Embedded Quote Form (High-Conversion Ads Landing Layout) */}
      <section className="bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: Headline, Value Prop & Call CTA */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              Certified Recycled OEM Auto Parts • Nationwide US Freight
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              {category.title}
            </h1>
            <p className="text-blue-100 text-base md:text-lg leading-relaxed">
              {category.heroDescription}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs font-medium text-blue-100">
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>6-Month Warranty</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2.5">
                <Truck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Fast US Freight</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2.5">
                <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                <span>VIN & Hollander Match</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="tel:+16173187948"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors shadow-lg"
              >
                <Phone className="w-4 h-4" />
                Call Parts Desk: (617) 318-7948
              </a>
              <Link
                href="/parts"
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-colors"
              >
                Browse All Live Stock
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right: Above-the-Fold Instant Quote Form */}
          <div className="lg:col-span-6">
            <VehicleQuoteBox vehicleDetails={{ category: category.shortTitle }} compact />
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Quick Make Drill-Down (All Top 20 US Makes + Active Stock) */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Shop {category.shortTitle} by Vehicle Make
              </h2>
              <p className="text-sm text-slate-500">
                Select your make for OEM interchange specs, ready-to-ship units, and fast nationwide sourcing.
              </p>
            </div>
            <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full font-medium self-start sm:self-auto">
              {mergedMakes.length} Makes Supported
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {mergedMakes.map((make) => (
              <Link
                key={make.slug}
                href={`/${category.slug}/${make.slug}`}
                className="p-3 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-slate-800 font-semibold text-sm transition-all flex items-center justify-between group"
              >
                <span className="flex items-center gap-2 truncate">
                  {make.inStock && (
                    <span
                      className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                      title="Ready-to-ship units in stock"
                    />
                  )}
                  <span className="truncate">{make.name}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        {/* Ready-to-Ship Featured Inventory */}
        {inStockItems.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Featured In-Stock {category.shortTitle}
                </h2>
                <p className="text-sm text-slate-500">
                  Inspected OEM assemblies ready for fast freight dispatch—or request any year/model above.
                </p>
              </div>
              <span className="text-xs bg-slate-200 text-slate-700 px-2.5 py-1 rounded-full font-medium">
                {inStockItems.length} Listed Units
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {inStockItems.slice(0, 9).map((item) => (
                <InventoryCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* How It Works & Buyer Proof */}
        <HowItWorksTrust partLabel={category.shortTitle} />

        {/* Inspection & Warranty 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              Our Certified Inspection Process
            </h3>
            <p className="text-slate-600 text-sm mb-4 leading-relaxed">
              Every {category.shortTitle.toLowerCase()} assembly undergoes thorough quality testing prior to dispatch:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {category.inspectionDetails.map((detail, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{detail}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-base">Warranty & Guarantee</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {category.warrantySummary}
              </p>
            </div>
            <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
              <Link href="/refunds" className="text-blue-600 hover:underline font-medium">
                Read full warranty and 30-day refund policy &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
