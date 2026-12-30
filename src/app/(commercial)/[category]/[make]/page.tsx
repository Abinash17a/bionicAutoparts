import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  getCategoryBySlug,
  getInventoryByVehicle,
  getActiveModels,
} from '@/lib/inventory/inventoryRepository';
import {
  TOP_US_MAKES,
  getTopMakeBySlug,
  MAKE_HUB_ELIGIBLE_CATEGORIES,
} from '@/lib/seo/topMakesData';
import { getTopModelsForMake } from '@/lib/seo/topModelsData';
import InventoryCard from '../../../components/InventoryCard';
import VehicleQuoteBox from '../../../components/VehicleQuoteBox';
import HowItWorksTrust from '../../../components/HowItWorksTrust';
import {
  ShieldCheck,
  Truck,
  ChevronRight,
  CheckCircle2,
  Wrench,
  Phone,
  Info,
} from 'lucide-react';

export const revalidate = 3600;

interface MakePageProps {
  params: { category: string; make: string };
}

export function generateStaticParams() {
  const params: { category: string; make: string }[] = [];
  for (const category of ['used-engines', 'used-transmissions']) {
    for (const make of TOP_US_MAKES) {
      params.push({ category, make: make.slug });
    }
  }
  return params;
}

export async function generateMetadata({ params }: MakePageProps): Promise<Metadata> {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const makeSlug = params.make.toLowerCase();
  const topMake = MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug)
    ? getTopMakeBySlug(makeSlug)
    : undefined;
  const inventoryResult = await getInventoryByVehicle(category.slug, makeSlug);
  const items = inventoryResult.items;

  if (items.length === 0 && !topMake) {
    notFound();
  }

  const makeName = items[0]?.make || topMake!.name;
  const title = `Used OEM ${makeName} ${category.shortTitle} | Tested & Warrantied`;
  const description = topMake
    ? `Buy genuine recycled OEM ${makeName} ${category.shortTitle.toLowerCase()} for ${topMake.popularModels.slice(0, 4).join(', ')} and more. VIN-verified fitment, 6-month replacement warranty, and nationwide US freight.`
    : `Shop genuine recycled OEM ${makeName} ${category.shortTitle.toLowerCase()} with compression/bench testing, 6-month replacement warranty, and nationwide freight shipping.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/${category.slug}/${makeSlug}`,
    },
    openGraph: {
      title,
      description,
      url: `/${category.slug}/${makeSlug}`,
      images: [{ url: category.image, alt: `Used OEM ${makeName} ${category.shortTitle}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [category.image],
    },
  };
}

export default async function MakePage({ params }: MakePageProps) {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const makeSlug = params.make.toLowerCase();
  const topMake = MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug)
    ? getTopMakeBySlug(makeSlug)
    : undefined;

  const [inventoryResult, availableModels] = await Promise.all([
    getInventoryByVehicle(category.slug, makeSlug),
    getActiveModels(category.slug, makeSlug),
  ]);
  const items = inventoryResult.items;

  if (items.length === 0 && !topMake) {
    notFound();
  }

  const makeName = items[0]?.make || topMake!.name;
  const isEngineCategory = category.slug === 'used-engines';
  const popularAssemblies = topMake
    ? isEngineCategory
      ? topMake.popularEngines
      : topMake.popularTransmissions
    : [];

  const siblingCategorySlug = isEngineCategory ? 'used-transmissions' : 'used-engines';
  const siblingCategoryLabel = isEngineCategory ? 'Used Transmissions' : 'Used Engines';
  const otherTopMakes = TOP_US_MAKES.filter((m) => m.slug !== makeSlug).slice(0, 8);
  const topModelsForMake = MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug)
    ? getTopModelsForMake(makeSlug)
    : [];
  const topModelSlugByName = new Map(
    topModelsForMake.map((m) => [m.modelName.toLowerCase(), m.modelSlug])
  );

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com';

  const faqs = [
    {
      q: `How do you verify fitment for a used ${makeName} ${isEngineCategory ? 'engine' : 'transmission'}?`,
      a:
        topMake?.fitmentTip ||
        `We cross-check your 17-digit VIN and Hollander Interchange number before shipping to guarantee exact OEM compatibility for your ${makeName}.`,
    },
    {
      q: `What warranty is included on used ${makeName} ${category.shortTitle.toLowerCase()}?`,
      a: category.warrantySummary,
    },
    {
      q: `How fast do you ship ${makeName} ${category.shortTitle.toLowerCase()} across the US?`,
      a: `Most in-stock and network-sourced ${makeName} ${category.shortTitle.toLowerCase()} ship via insured commercial freight within 3–5 business days to any US repair shop or residential address.`,
    },
  ];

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
          {
            '@type': 'ListItem',
            position: 3,
            name: `${makeName} ${category.shortTitle}`,
            item: `${siteUrl}/${category.slug}/${makeSlug}`,
          },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: `Used OEM ${makeName} ${category.shortTitle}`,
        description: `Verified recycled OEM ${makeName} ${category.shortTitle.toLowerCase()} inventory and nationwide sourcing.`,
        url: `${siteUrl}/${category.slug}/${makeSlug}`,
        ...(items.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: items.length,
                itemListElement: items.slice(0, 20).map((item, idx) => ({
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
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.a,
          },
        })),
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
          <Link href={`/${category.slug}`} className="hover:text-blue-600 transition-colors">
            {category.shortTitle}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">{makeName}</span>
        </div>
      </div>

      {/* Above-the-Fold Hero Section with Embedded Make-Specific Quote Form */}
      <section className="bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              OEM Compatibility Verified • Nationwide Sourcing Network
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Used OEM {makeName} {category.shortTitle}
            </h1>
            <p className="text-blue-100 text-base md:text-lg leading-relaxed">
              Source genuine recycled {makeName} {category.shortTitle.toLowerCase()} from low-mileage donor vehicles. Every assembly is compression/bench inspected, matched to your VIN, and backed by our 6-month replacement warranty.
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-blue-200">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                6-Month Replacement Warranty
              </span>
              <span className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-emerald-400" />
                Nationwide Commercial & Residential Freight
              </span>
              <span className="flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-amber-400" />
                Hollander Interchange Verified
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="tel:+16173187948"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors shadow-lg"
              >
                <Phone className="w-4 h-4" />
                Call (617) 318-7948
              </a>
              {MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug) && topMake && (
                <Link
                  href={`/${siblingCategorySlug}/${makeSlug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-colors"
                >
                  Shop {makeName} {siblingCategoryLabel}
                  <ChevronRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <VehicleQuoteBox
              vehicleDetails={{ make: makeName, category: category.shortTitle }}
              compact
            />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* In-Stock Units (when available) */}
        {items.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-slate-900">
                In-Stock {makeName} {category.shortTitle}
              </h2>
              <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full font-semibold">
                {items.length} Units Ready to Ship
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => (
                <InventoryCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* Active Models Navigation (if stocked) */}
        {availableModels.length > 0 && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900 mb-3">
              Browse In-Stock {makeName} Models
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {availableModels.map((m) => (
                <Link
                  key={m.slug}
                  href={`/${category.slug}/${makeSlug}/${m.slug}`}
                  className="p-3 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-slate-800 font-semibold text-sm transition-all flex items-center justify-between group"
                >
                  <span>{m.name}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Top Make OEM Sourcing Coverage & Popular Models/Codes */}
        {topMake && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                Popular {makeName} Models We Source Daily
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Direct nationwide salvage & dismantling network access for late-model and classic {makeName} vehicles:
              </p>
              <div className="flex flex-wrap gap-2">
                {topMake.popularModels.map((modelName) => {
                  const matchedModelSlug = topModelSlugByName.get(modelName.toLowerCase());
                  if (matchedModelSlug) {
                    return (
                      <Link
                        key={modelName}
                        href={`/${category.slug}/${makeSlug}/${matchedModelSlug}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-semibold border border-blue-200 transition-colors"
                      >
                        <span>{makeName} {modelName}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-blue-600" />
                      </Link>
                    );
                  }
                  return (
                    <span
                      key={modelName}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200"
                    >
                      {makeName} {modelName}
                    </span>
                  );
                })}
              </div>
            </div>

            {popularAssemblies.length > 0 && (
              <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
                <h2 className="text-lg font-bold text-slate-900 mb-2">
                  Most-Requested {makeName} {isEngineCategory ? 'OEM Engines' : 'OEM Transmissions'}
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  High-demand assemblies tested and matched by Hollander Interchange and 17-digit VIN:
                </p>
                <ul className="space-y-2">
                  {popularAssemblies.map((asm) => (
                    <li key={asm} className="flex items-center gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-medium">{asm}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* How It Works & Buyer Proof */}
        <HowItWorksTrust partLabel={`${makeName} ${category.shortTitle}`} />

        {/* Make-Specific VIN Fitment Tip + Inspection Standards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold text-slate-900 mb-3">
              {makeName} {category.shortTitle} Inspection & Quality Checklist
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              {category.inspectionDetails.map((detail, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{detail}</span>
                </div>
              ))}
            </div>
            {topMake && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 leading-relaxed">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Fitment Tip for {makeName} Buyers: </span>
                  {topMake.fitmentTip}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              {makeName} {category.shortTitle} FAQs
            </h3>
            <div className="space-y-3">
              {faqs.map((f, i) => (
                <div key={i} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                  <h4 className="text-xs font-bold text-slate-900 mb-1">{f.q}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Internal Links to Other Popular Makes */}
        {MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug) && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-3">
              Explore Other Popular {category.shortTitle} Makes
            </h3>
            <div className="flex flex-wrap gap-2">
              {otherTopMakes.map((m) => (
                <Link
                  key={m.slug}
                  href={`/${category.slug}/${m.slug}`}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold transition-colors"
                >
                  Used {m.name} {category.shortTitle}
                </Link>
              ))}
              <Link
                href={`/${category.slug}`}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
              >
                View All Makes &rarr;
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
