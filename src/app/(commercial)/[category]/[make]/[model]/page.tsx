import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  getCategoryBySlug,
  getInventoryByVehicle,
  getActiveYears,
} from '@/lib/inventory/inventoryRepository';
import { MAKE_HUB_ELIGIBLE_CATEGORIES } from '@/lib/seo/topMakesData';
import {
  TOP_US_MODELS,
  getTopModelBySlugs,
  getTopModelsForMake,
} from '@/lib/seo/topModelsData';
import InventoryCard from '../../../../components/InventoryCard';
import VehicleQuoteBox from '../../../../components/VehicleQuoteBox';
import HowItWorksTrust from '../../../../components/HowItWorksTrust';
import {
  ShieldCheck,
  Truck,
  ChevronRight,
  CheckCircle2,
  Phone,
  Wrench,
  Info,
} from 'lucide-react';

export const revalidate = 3600;

interface ModelPageProps {
  params: { category: string; make: string; model: string };
}

export function generateStaticParams() {
  const params: { category: string; make: string; model: string }[] = [];
  for (const category of ['used-engines', 'used-transmissions']) {
    for (const m of TOP_US_MODELS) {
      params.push({ category, make: m.makeSlug, model: m.modelSlug });
    }
  }
  return params;
}

export async function generateMetadata({ params }: ModelPageProps): Promise<Metadata> {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const makeSlug = params.make.toLowerCase();
  const modelSlug = params.model.toLowerCase();
  const topModel = MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug)
    ? getTopModelBySlugs(makeSlug, modelSlug)
    : undefined;

  const inventoryResult = await getInventoryByVehicle(category.slug, makeSlug, modelSlug);
  const items = inventoryResult.items;

  if (items.length === 0 && !topModel) {
    notFound();
  }

  const makeName = items[0]?.make || topModel!.makeName;
  const modelName = items[0]?.model || topModel!.modelName;
  const title = `Used ${makeName} ${modelName} ${category.shortTitle} | OEM Tested & Warrantied`;
  const description = topModel
    ? `Shop tested used OEM ${makeName} ${modelName} ${category.shortTitle.toLowerCase()} (${topModel.popularYears}). VIN-matched Hollander interchange, 6-month replacement warranty, and fast US freight.`
    : `Find certified recycled OEM ${makeName} ${modelName} ${category.shortTitle.toLowerCase()} with verified mileage, compression/bench testing, 6-month warranty, and fast nationwide delivery.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/${category.slug}/${makeSlug}/${modelSlug}`,
    },
    openGraph: {
      title,
      description,
      url: `/${category.slug}/${makeSlug}/${modelSlug}`,
      images: [{ url: category.image, alt: `Used ${makeName} ${modelName} ${category.shortTitle}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [category.image],
    },
  };
}

export default async function ModelPage({ params }: ModelPageProps) {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const makeSlug = params.make.toLowerCase();
  const modelSlug = params.model.toLowerCase();
  const topModel = MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug)
    ? getTopModelBySlugs(makeSlug, modelSlug)
    : undefined;

  const [inventoryResult, availableYears] = await Promise.all([
    getInventoryByVehicle(category.slug, makeSlug, modelSlug),
    getActiveYears(category.slug, makeSlug, modelSlug),
  ]);
  const items = inventoryResult.items;

  if (items.length === 0 && !topModel) {
    notFound();
  }

  const makeName = items[0]?.make || topModel!.makeName;
  const modelName = items[0]?.model || topModel!.modelName;
  const isEngineCategory = category.slug === 'used-engines';
  const siblingCategorySlug = isEngineCategory ? 'used-transmissions' : 'used-engines';
  const siblingCategoryLabel = isEngineCategory ? 'Used Transmissions' : 'Used Engines';
  const popularAssemblies = topModel
    ? isEngineCategory
      ? topModel.engineOptions
      : topModel.transmissionOptions
    : [];
  const otherModelsForMake = getTopModelsForMake(makeSlug).filter(
    (m) => m.modelSlug !== modelSlug
  );
  const inStockYearsSet = new Set(availableYears.map(Number));
  const popularYearRange = [
    2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010,
  ];
  const displayYears = topModel
    ? Array.from(new Set([...availableYears.map(Number), ...popularYearRange])).sort((a, b) => b - a)
    : availableYears.map(Number).sort((a, b) => b - a);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com';

  const faqs = [
    {
      q: `How do I make sure a used ${makeName} ${modelName} ${isEngineCategory ? 'engine' : 'transmission'} fits my vehicle?`,
      a:
        topModel?.interchangeNote ||
        `Share your 17-digit VIN when requesting a quote. We verify the VIN 8th digit and Hollander Interchange number before shipping.`,
    },
    {
      q: `Are used ${makeName} ${modelName} ${category.shortTitle.toLowerCase()} tested and warrantied?`,
      a: category.warrantySummary,
    },
    {
      q: `Can you ship a ${makeName} ${modelName} ${isEngineCategory ? 'engine' : 'transmission'} directly to my mechanic?`,
      a: `Yes — we ship via insured commercial freight directly to your repair shop or residential address nationwide in 3–5 business days.`,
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
          {
            '@type': 'ListItem',
            position: 4,
            name: `${makeName} ${modelName}`,
            item: `${siteUrl}/${category.slug}/${makeSlug}/${modelSlug}`,
          },
        ],
      },
      {
        '@type': 'CollectionPage',
        name: `Used ${makeName} ${modelName} ${category.shortTitle}`,
        description: `Certified recycled OEM ${makeName} ${modelName} ${category.shortTitle.toLowerCase()} catalog and sourcing.`,
        url: `${siteUrl}/${category.slug}/${makeSlug}/${modelSlug}`,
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
          <Link href={`/${category.slug}/${makeSlug}`} className="hover:text-blue-600 transition-colors">
            {makeName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-800 font-medium">{modelName}</span>
        </div>
      </div>

      {/* Above-the-Fold Hero with Embedded Model-Specific Quote Form */}
      <section className="bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              Hollander Interchange Matched {topModel ? `• ${topModel.popularYears}` : ''}
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Used OEM {makeName} {modelName} {category.shortTitle}
            </h1>
            <p className="text-blue-100 text-base md:text-lg leading-relaxed">
              Get a tested, low-mileage OEM replacement {category.shortTitle.toLowerCase()} for your {makeName} {modelName}. Verified by 17-digit VIN, backed by our 6-month replacement warranty, and shipped directly to your repair shop or home.
            </p>
            <div className="flex flex-wrap gap-4 text-xs font-medium text-blue-200">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                6-Month Replacement Warranty
              </span>
              <span className="flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-emerald-400" />
                Direct Freight to Shop or Home
              </span>
              <span className="flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-amber-400" />
                VIN Fitment Guaranteed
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
              {MAKE_HUB_ELIGIBLE_CATEGORIES.has(category.slug) && topModel && (
                <Link
                  href={`/${siblingCategorySlug}/${makeSlug}/${modelSlug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-colors"
                >
                  {makeName} {modelName} {siblingCategoryLabel}
                  <ChevronRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <VehicleQuoteBox
              vehicleDetails={{
                make: makeName,
                model: modelName,
                category: category.shortTitle,
              }}
              compact
            />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* In-Stock Units */}
        {items.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-slate-900">
                Available {makeName} {modelName} Inventory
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

        {/* Year Navigation (In-Stock + Popular Model Years for Top 30 Models) */}
        {displayYears.length > 0 && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Select {makeName} {modelName} Model Year
                </h2>
                <p className="text-sm text-slate-500">
                  Choose your exact model year for VIN-verified engine/transmission fitment and pricing.
                </p>
              </div>
              {inStockYearsSet.size > 0 && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full self-start sm:self-auto">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  In-Stock Ready to Ship
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
              {displayYears.map((yr) => {
                const isInStock = inStockYearsSet.has(yr);
                return (
                  <Link
                    key={yr}
                    href={`/${category.slug}/${makeSlug}/${modelSlug}/${yr}`}
                    className={`p-2.5 rounded-lg border text-sm font-bold text-center transition-all flex items-center justify-center gap-1.5 ${
                      isInStock
                        ? 'border-emerald-300 bg-emerald-50/50 hover:border-emerald-500 text-slate-900'
                        : 'border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-800'
                    }`}
                  >
                    {isInStock && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    )}
                    <span>{yr}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Model-Specific OEM Configurations & Interchange Tip */}
        {topModel && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                Supported {makeName} {modelName} {isEngineCategory ? 'OEM Engines' : 'OEM Transmissions'} ({topModel.popularYears})
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Common factory assemblies we source and test daily across our nationwide yard network:
              </p>
              <ul className="space-y-2.5">
                {popularAssemblies.map((opt) => (
                  <li key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-medium">{opt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 flex flex-col justify-between space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 mb-3">
                  {makeName} {modelName} Fitment & Ordering Guide
                </h2>
                <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 leading-relaxed mb-4">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Critical Interchange Note: </span>
                    {topModel.interchangeNote}
                  </div>
                </div>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>VIN 8th Digit Check:</strong> Share your 17-digit VIN above so we match sensors, emissions, and bellhousing revisions.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>6-Month Warranty:</strong> Covers internal lubricated components, block, cylinder heads, and transmission gearing.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* How It Works & Buyer Proof */}
        <HowItWorksTrust partLabel={`${makeName} ${modelName} ${category.shortTitle}`} />

        {/* FAQs & Related Models */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-3">
            <h3 className="text-lg font-bold text-slate-900">
              {makeName} {modelName} {category.shortTitle} FAQs
            </h3>
            {faqs.map((f, idx) => (
              <div key={idx} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                <h4 className="text-sm font-bold text-slate-900 mb-1">{f.q}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              More {makeName} {category.shortTitle}
            </h3>
            <div className="flex flex-col gap-2">
              {otherModelsForMake.map((m) => (
                <Link
                  key={m.modelSlug}
                  href={`/${category.slug}/${makeSlug}/${m.modelSlug}`}
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50 text-slate-800 hover:text-blue-700 text-xs font-semibold flex items-center justify-between transition-colors"
                >
                  <span>Used {m.makeName} {m.modelName} {category.shortTitle}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              ))}
              <Link
                href={`/${category.slug}/${makeSlug}`}
                className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold text-center hover:bg-slate-800 transition-colors"
              >
                All {makeName} {category.shortTitle} &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
