import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  getCategoryBySlug,
  getInventoryByVehicle,
  getRelatedInventory,
} from '@/lib/inventory/inventoryRepository';
import { MAKE_HUB_ELIGIBLE_CATEGORIES } from '@/lib/seo/topMakesData';
import { getTopModelBySlugs } from '@/lib/seo/topModelsData';
import InventoryCard from '../../../../../components/InventoryCard';
import VehicleQuoteBox from '../../../../../components/VehicleQuoteBox';
import HowItWorksTrust from '../../../../../components/HowItWorksTrust';
import {
  ShieldCheck,
  Truck,
  Wrench,
  ChevronRight,
  Phone,
  CheckCircle2,
  Info,
} from 'lucide-react';

export const revalidate = 3600;

const BROWSE_YEARS = [
  2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010,
];

interface YearModelPageProps {
  params: { category: string; make: string; model: string; year: string };
}

function getEligibleTopModel(categorySlug: string, makeSlug: string, modelSlug: string, year: string) {
  const yearNum = Number(year);
  const isSupportedYear = /^\d{4}$/.test(year) && yearNum >= 2005 && yearNum <= 2025;
  if (!isSupportedYear || !MAKE_HUB_ELIGIBLE_CATEGORIES.has(categorySlug)) {
    return undefined;
  }
  return getTopModelBySlugs(makeSlug, modelSlug);
}

export async function generateMetadata({ params }: YearModelPageProps): Promise<Metadata> {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const makeSlug = params.make.toLowerCase();
  const modelSlug = params.model.toLowerCase();
  const year = params.year;
  const topModel = getEligibleTopModel(category.slug, makeSlug, modelSlug, year);
  const inventoryResult = await getInventoryByVehicle(category.slug, makeSlug, modelSlug, year);
  const items = inventoryResult.items;

  if (items.length === 0 && !topModel) {
    notFound();
  }

  const makeName = items[0]?.make || topModel!.makeName;
  const modelName = items[0]?.model || topModel!.modelName;
  const previewImage = items[0]?.image || category.image;
  const title = `${year} ${makeName} ${modelName} Used ${category.shortTitle} | OEM Fitment & Warranty`;
  const description = `Buy tested OEM ${year} ${makeName} ${modelName} used ${category.shortTitle.toLowerCase()}. Compression/bench inspected, VIN & Hollander interchange verified, 6-month warranty, and nationwide freight.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/${category.slug}/${makeSlug}/${modelSlug}/${year}`,
    },
    openGraph: {
      title,
      description,
      url: `/${category.slug}/${makeSlug}/${modelSlug}/${year}`,
      images: [{ url: previewImage, alt: `${year} ${makeName} ${modelName} Used ${category.shortTitle}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [previewImage],
    },
  };
}

export default async function YearModelPage({ params }: YearModelPageProps) {
  const category = await getCategoryBySlug(params.category);
  if (!category) {
    notFound();
  }

  const makeSlug = params.make.toLowerCase();
  const modelSlug = params.model.toLowerCase();
  const year = params.year;
  const topModel = getEligibleTopModel(category.slug, makeSlug, modelSlug, year);

  const [inventoryResult, relatedParts] = await Promise.all([
    getInventoryByVehicle(category.slug, makeSlug, modelSlug, year),
    getRelatedInventory(makeSlug, modelSlug, year, category.slug),
  ]);
  const items = inventoryResult.items;

  if (items.length === 0 && !topModel) {
    notFound();
  }

  const makeName = items[0]?.make || topModel!.makeName;
  const modelName = items[0]?.model || topModel!.modelName;
  const isEngineCategory = category.slug === 'used-engines';
  const assemblyOptions = topModel
    ? isEngineCategory
      ? topModel.engineOptions
      : topModel.transmissionOptions
    : [];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com';

  const faqs = [
    {
      q: `How do you confirm a used ${year} ${makeName} ${modelName} ${isEngineCategory ? 'engine' : 'transmission'} fits my exact vehicle?`,
      a:
        topModel?.interchangeNote ||
        `We cross-check your 17-digit VIN (including the 8th digit engine code and 10th digit model year) and Hollander Interchange number before shipping.`,
    },
    {
      q: `What warranty comes with a used ${year} ${makeName} ${modelName} ${category.shortTitle.toLowerCase()}?`,
      a: category.warrantySummary,
    },
    {
      q: `How fast can you ship a ${year} ${makeName} ${modelName} ${isEngineCategory ? 'engine' : 'transmission'}?`,
      a: `Most in-stock and network-sourced ${year} ${makeName} ${modelName} assemblies ship via insured commercial freight directly to your repair shop or home in 3–5 business days.`,
    },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: category.title, item: `${siteUrl}/${category.slug}` },
          { '@type': 'ListItem', position: 3, name: `${makeName} ${category.shortTitle}`, item: `${siteUrl}/${category.slug}/${makeSlug}` },
          { '@type': 'ListItem', position: 4, name: `${makeName} ${modelName}`, item: `${siteUrl}/${category.slug}/${makeSlug}/${modelSlug}` },
          { '@type': 'ListItem', position: 5, name: `${year} ${modelName}`, item: `${siteUrl}/${category.slug}/${makeSlug}/${modelSlug}/${year}` },
        ],
      },
      {
        '@type': 'ItemPage',
        name: `${year} ${makeName} ${modelName} Used ${category.shortTitle}`,
        description: `Tested recycled OEM ${year} ${makeName} ${modelName} ${category.shortTitle.toLowerCase()} replacement assemblies with verified interchange and 6-month warranty.`,
        url: `${siteUrl}/${category.slug}/${makeSlug}/${modelSlug}/${year}`,
        ...(items.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: items.length,
                itemListElement: items.map((item, idx) => ({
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
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
          <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link href={`/${category.slug}`} className="hover:text-blue-600 transition-colors">
            {category.shortTitle}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link href={`/${category.slug}/${makeSlug}`} className="hover:text-blue-600 transition-colors">
            {makeName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <Link href={`/${category.slug}/${makeSlug}/${modelSlug}`} className="hover:text-blue-600 transition-colors">
            {modelName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-slate-800 font-bold">{year}</span>
        </div>
      </div>

      {/* Above-the-Fold 2-Column Hero with Embedded Quote Form */}
      <section className="bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white py-10 md:py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              ✓ Genuine Recycled OEM Auto Parts • VIN Verified
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
              {year} {makeName} {modelName} Used {category.shortTitle}
            </h1>
            <p className="text-blue-100 text-base md:text-lg leading-relaxed">
              Direct replacement {category.shortTitle.toLowerCase()} for your {year} {makeName} {modelName}. Sourced from low-mileage donor vehicles, tested for mechanical integrity, and backed by our 6-month replacement warranty.
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-blue-200">
              <span className="flex items-center gap-1.5 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                6-Month Warranty
              </span>
              <span className="flex items-center gap-1.5 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700">
                <Truck className="w-4 h-4 text-emerald-400" />
                3–5 Day US Freight
              </span>
              <span className="flex items-center gap-1.5 bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-700">
                <Wrench className="w-4 h-4 text-amber-400" />
                Hollander Verified
              </span>
            </div>
            <div className="pt-1">
              <a
                href="tel:+16173187948"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors shadow-lg"
              >
                <Phone className="w-4 h-4" />
                Call Parts Desk: (617) 318-7948
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <VehicleQuoteBox
              vehicleDetails={{
                year,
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
        {/* In-Stock Units (when available) */}
        {items.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  In-Stock {year} {makeName} {modelName} Units
                </h2>
                <p className="text-sm text-slate-500">
                  Exact fitment assemblies inspected and ready for freight dispatch
                </p>
              </div>
              <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-bold">
                {items.length} {items.length === 1 ? 'Unit In Stock' : 'Units In Stock'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((item) => (
                <InventoryCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* OEM Options & Fitment Guidelines */}
        {topModel && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                {makeName} {modelName} {isEngineCategory ? 'OEM Engine' : 'OEM Transmission'} Options
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Common assemblies sourced across our nationwide dismantling network for {year} {makeName} {modelName}:
              </p>
              <ul className="space-y-2.5">
                {assemblyOptions.map((opt) => (
                  <li key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-medium">{opt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                {year} {makeName} {modelName} Fitment Checklist
              </h2>
              <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 leading-relaxed">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Interchange Note: </span>
                  {topModel.interchangeNote}
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                All assemblies include our 6-Month Standard Replacement Warranty covering internal lubricated components, cylinder blocks, heads, and transmission gears.{' '}
                <Link href="/refunds" className="text-blue-600 font-semibold hover:underline">
                  Read full warranty &amp; return policy &rarr;
                </Link>
              </p>
            </div>
          </div>
        )}

        {/* How It Works & Buyer Proof */}
        <HowItWorksTrust partLabel={`${year} ${makeName} ${modelName} ${category.shortTitle}`} />

        {/* Related Parts for this exact Year/Make/Model */}
        {relatedParts.length > 0 && (
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-3">
              Other Available Parts for {year} {makeName} {modelName}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedParts.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/parts/${rel.id}`}
                  className="p-3.5 rounded-lg border border-slate-200 hover:border-blue-500 hover:shadow-sm transition-all flex items-center justify-between group"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                      {rel.partName}
                    </p>
                    <p className="text-xs text-slate-500">{rel.categoryName} • {rel.priceFormatted}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* FAQs + Other Model Years */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-slate-200 space-y-3">
            <h3 className="text-lg font-bold text-slate-900">
              {year} {makeName} {modelName} {category.shortTitle} FAQs
            </h3>
            {faqs.map((f, idx) => (
              <div key={idx} className="border-b border-slate-100 last:border-0 pb-3 last:pb-0">
                <h4 className="text-sm font-bold text-slate-900 mb-1">{f.q}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>

          {topModel && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h3 className="text-base font-bold text-slate-900 mb-3">
                Other {makeName} {modelName} Years
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {BROWSE_YEARS.map((yr) => (
                  <Link
                    key={yr}
                    href={`/${category.slug}/${makeSlug}/${modelSlug}/${yr}`}
                    className={`px-2 py-2 rounded-lg text-xs font-bold text-center border transition-colors ${
                      String(yr) === year
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 hover:bg-blue-50 text-slate-800 border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    {yr}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
