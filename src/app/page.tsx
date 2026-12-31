import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { CarPartsCardsSection } from './components/CarPartsCard';
import { CarAboutSection } from './components/CarAboutSection';
import InventoryCard from './components/InventoryCard';
import { HomeSearchIsland } from './components/HomeSearchIsland';
import { getAllActiveInventory } from '@/lib/inventory/inventoryRepository';
import { blogs } from './data/blogsData';

const TestimonialsSection = dynamic(
  () => import('./components/Testimonials').then((mod) => mod.TestimonialsSection),
  {
    loading: () => <div className="min-h-[300px]" />,
  }
);

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Used Auto Parts Online | Recycled OEM Engines & Transmissions',
  description:
    'Find compression-tested recycled OEM engines, bench-tested transmissions, and factory body panels with a 6-month warranty and nationwide freight shipping.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Used Auto Parts Online | Recycled OEM Engines & Transmissions',
    description:
      'Compression-tested recycled OEM engines, bench-tested transmissions, and factory body panels with 6-month warranty and nationwide freight.',
    url: '/',
    images: [
      {
        url: '/carouselImages/herosectiono.jpg',
        width: 1200,
        height: 630,
        alt: 'USA Used Auto Parts — Certified Recycled OEM Engines & Transmissions',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Used Auto Parts Online | Recycled OEM Engines & Transmissions',
    description:
      'Compression-tested recycled OEM engines, bench-tested transmissions, and factory body panels with 6-month warranty.',
    images: ['/carouselImages/herosectiono.jpg'],
  },
};

const CATEGORY_SHORTCUTS = [
  { href: '/used-engines', label: 'Used Engines' },
  { href: '/used-transmissions', label: 'Used Transmissions' },
  { href: '/used-body-parts', label: 'Body Parts' },
  { href: '/used-interior-parts', label: 'Interior Parts' },
];

const POPULAR_MAKE_LINKS = [
  { href: '/used-engines/ford', label: 'Ford Engines' },
  { href: '/used-engines/chevrolet', label: 'Chevrolet Engines' },
  { href: '/used-engines/toyota', label: 'Toyota Engines' },
  { href: '/used-engines/honda', label: 'Honda Engines' },
  { href: '/used-engines/jeep', label: 'Jeep Engines' },
  { href: '/used-engines/ram', label: 'Ram Engines' },
  { href: '/used-engines/gmc', label: 'GMC Engines' },
  { href: '/used-engines/hyundai', label: 'Hyundai Engines' },
  { href: '/used-transmissions/ford', label: 'Ford Transmissions' },
  { href: '/used-transmissions/nissan', label: 'Nissan CVT & Transmissions' },
  { href: '/used-transmissions/chevrolet', label: 'Chevy Transmissions' },
  { href: '/used-transmissions/toyota', label: 'Toyota Transmissions' },
];

const POPULAR_MODEL_LINKS = [
  { href: '/used-engines/ford/f-150', label: 'Ford F-150 Engines' },
  { href: '/used-engines/chevrolet/silverado-1500', label: 'Silverado 1500 Engines' },
  { href: '/used-engines/toyota/camry', label: 'Toyota Camry Engines' },
  { href: '/used-transmissions/nissan/altima', label: 'Nissan Altima CVTs' },
  { href: '/used-engines/jeep/wrangler', label: 'Jeep Wrangler Engines' },
  { href: '/used-engines/honda/accord', label: 'Honda Accord Engines' },
  { href: '/used-transmissions/ford/f-150', label: 'Ford F-150 Transmissions' },
  { href: '/used-engines/hyundai/sonata', label: 'Hyundai Sonata Engines' },
];

export default async function Home() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://usausedautopart.com';
  const inventoryItems = await getAllActiveInventory();
  const featuredItems = inventoryItems.slice(0, 6);
  const featuredGuides = [...blogs].slice(-6).reverse();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        name: 'Featured Ready-to-Ship Used Auto Parts',
        numberOfItems: featuredItems.length,
        itemListElement: featuredItems.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${item.year} ${item.make} ${item.model} ${item.partName}`,
          url: `${siteUrl}/parts/${item.id}`,
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Do your used engines and transmissions include a warranty?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Every certified recycled OEM engine and transmission comes with our standard 6-month replacement warranty and a 30-day return window.',
            },
          },
          {
            '@type': 'Question',
            name: 'How do you verify part fitment before shipping?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'We verify fitment using your 17-character VIN, Hollander interchange numbers, and OEM part numbers to confirm exact compatibility before dispatch.',
            },
          },
          {
            '@type': 'Question',
            name: 'How fast is nationwide shipping for used auto parts?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'In-stock assemblies ship via insured commercial or residential freight across all 50 US states, typically arriving within 3 to 5 business days.',
            },
          },
        ],
      },
    ],
  };

  return (
    <div
      className="min-h-screen"
      style={{
        backgroundColor: '#023047',
      }}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <section className="w-full p-0">
        <div className="w-full relative min-h-[580px]">
          <Image
            src="/carouselImages/herosectiono.jpg"
            alt="Certified OEM Auto Parts Background"
            fill
            sizes="100vw"
            style={{ objectFit: 'cover' }}
            className="z-0"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-900/55 to-slate-950/45 z-10" />
          <div className="relative z-20 w-full">
            <div className="max-w-7xl mx-auto w-full h-auto px-4 lg:px-6 pt-28 pb-8 md:py-12 lg:pt-36">
              <div className="flex flex-col md:flex-row w-full gap-8 items-center justify-between">
                {/* Left Hero Text */}
                <div className="flex-1 text-left md:pr-8 mb-10 md:mb-0">
                  <span className="inline-block px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/30 text-blue-200 border border-blue-400/40 mb-4 backdrop-blur-sm">
                    Certified Recycled OEM Auto Parts
                  </span>
                  <h1 className="text-4xl md:text-6xl font-extrabold text-white leading-tight mb-4 drop-shadow-lg">
                    Find Quality Used Auto Parts Fast
                  </h1>
                  <p className="text-lg md:text-xl text-blue-100 font-medium mb-6 drop-shadow-md">
                    Compression-tested engines, bench-tested transmissions, and factory body panels with 6-month warranty and nationwide freight.
                  </p>

                  {/* Desktop Category Shortcuts & CTA */}
                  <div className="hidden md:block">
                    <div className="grid grid-cols-2 gap-2.5 mb-6 max-w-md">
                      {CATEGORY_SHORTCUTS.map((cat) => (
                        <Link
                          key={cat.href}
                          href={cat.href}
                          className="px-3.5 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 backdrop-blur text-center transition-all"
                        >
                          {cat.label}
                        </Link>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <Link
                        href="/parts"
                        className="inline-flex items-center justify-center bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold py-3.5 px-6 rounded-lg text-sm shadow-lg transition-all duration-200"
                      >
                        Browse All Catalog Parts &rarr;
                      </Link>
                      <Link
                        href="/car-guide"
                        className="inline-flex items-center justify-center bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3.5 px-6 rounded-lg text-sm shadow-lg transition-all duration-200"
                      >
                        Free US Vehicle Guide (NHTSA &amp; VIN) &rarr;
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Right Form */}
                <div className="w-full md:w-3/5 lg:w-1/2 flex flex-col items-center">
                  <HomeSearchIsland />

                  {/* Mobile Category Shortcuts & CTA (Below Form) */}
                  <div className="w-full max-w-sm mt-6 md:hidden">
                    <Link
                      href="/parts"
                      className="w-full inline-flex items-center justify-center bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold py-3.5 px-6 rounded-lg text-base shadow-lg transition-all duration-200"
                    >
                      Browse All Catalog Parts &rarr;
                    </Link>

                    <Link
                      href="/car-guide"
                      className="w-full mt-2.5 inline-flex items-center justify-center bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 px-6 rounded-lg text-sm shadow-lg transition-all duration-200"
                    >
                      Free US Vehicle Guide (NHTSA &amp; VIN) &rarr;
                    </Link>

                    <div className="grid grid-cols-2 gap-2.5 mt-4">
                      {CATEGORY_SHORTCUTS.map((cat) => (
                        <Link
                          key={cat.href}
                          href={cat.href}
                          className="px-3.5 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold text-xs border border-white/20 backdrop-blur text-center transition-all"
                        >
                          {cat.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live In-Stock Inventory Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Live In-Stock Inventory
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                Featured Ready-to-Ship Auto Parts
              </h2>
              <p className="text-sm sm:text-base text-slate-300 mt-1">
                Verified OEM engines, transmissions, and assemblies with 6-month warranty and nationwide freight.
              </p>
            </div>
            <Link
              href="/parts"
              className="inline-flex items-center self-start sm:self-auto px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-all shadow-md shrink-0"
            >
              Browse All Inventory &rarr;
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredItems.map((item) => (
              <InventoryCard key={item.id} item={item} />
            ))}
          </div>
        </div>

        <CarAboutSection />
        <CarPartsCardsSection />

        {/* Popular OEM Makes & Models Internal Linking Hub */}
        <section className="bg-slate-900 py-12 px-4 sm:px-6 lg:px-8 border-t border-slate-800">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-400">
                  Direct Nationwide Sourcing
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                  Popular OEM Makes &amp; Models We Source Daily
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  Explore VIN-verified engine and transmission hubs backed by our 6-month replacement warranty.
                </p>
              </div>
              <Link
                href="/used-engines"
                className="inline-flex items-center self-start sm:self-auto px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shrink-0"
              >
                Explore All Makes &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {POPULAR_MAKE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-400/50 text-slate-100 hover:text-white text-xs sm:text-sm font-semibold transition-all flex items-center justify-between"
                >
                  <span>{item.label}</span>
                  <span className="text-blue-400">&rarr;</span>
                </Link>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Top Requested Model Hubs
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_MODEL_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="px-3.5 py-2 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/30 text-blue-100 hover:text-white text-xs font-semibold transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Server-Rendered Automotive Buying & Fitment Guides (Strong Internal Linking) */}
        <section className="bg-white py-14 px-4 sm:px-6 lg:px-8 border-t border-slate-200">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  OEM Fitment &amp; Buying Resources
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Latest Used Auto Parts Guides
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Expert checklists on compression testing, VIN fitment, Hollander interchange, and nationwide freight.
                </p>
              </div>
              <Link
                href="/blogs"
                className="inline-flex items-center self-start sm:self-auto px-4 py-2 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold transition-colors shrink-0"
              >
                View All {blogs.length} Buying Guides &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredGuides.map((guide) => (
                <Link
                  key={guide.slug}
                  href={`/blogs/${guide.slug}`}
                  className="group p-5 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200 hover:border-blue-400 transition-all flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wide text-blue-700 bg-blue-100/80 px-2.5 py-0.5 rounded-full mb-2.5">
                      {guide.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug mb-2">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {guide.metaDescription || guide.description}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs font-semibold text-blue-700">
                    <span>Read Guide &rarr;</span>
                    <span className="text-slate-400 font-normal">{guide.readTime}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <TestimonialsSection />
      </section>
    </div>
  );
}
