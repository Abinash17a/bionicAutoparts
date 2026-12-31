"use client";

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CategoryMeta, InventoryItem } from '@/lib/inventory/inventoryRepository';
import InventoryCard from '../components/InventoryCard';
import VehicleQuoteBox from '../components/VehicleQuoteBox';
import { Search, ChevronRight, Layers, X } from 'lucide-react';

const MAKE_LOGO_MAP: Record<string, string> = {
  toyota: '/car-logos/toyota.png',
  ford: '/car-logos/ford.png',
  chevrolet: '/car-logos/chevrolet.png',
  chevy: '/car-logos/chevrolet.png',
  honda: '/car-logos/honda.png',
  bmw: '/car-logos/bmw.png',
  nissan: '/car-logos/nissan.png',
  jeep: '/car-logos/jeep.png',
  dodge: '/car-logos/dodge.png',
  ram: '/car-logos/ram.png',
  gmc: '/car-logos/gmc.png',
  subaru: '/car-logos/subaru.png',
  hyundai: '/car-logos/hyundai.png',
  kia: '/car-logos/kia.png',
  'mercedes-benz': '/car-logos/mercedes-benz.png',
  audi: '/car-logos/audi.png',
  lexus: '/car-logos/lexus.png',
  acura: '/car-logos/acura.png',
  infiniti: '/car-logos/infiniti.png',
  volkswagen: '/car-logos/volkswagen.png',
  mazda: '/car-logos/mazda.png',
  chrysler: '/car-logos/chrysler.png',
  cadillac: '/car-logos/cadillac.png',
  buick: '/car-logos/buick.png',
  volvo: '/car-logos/volvo.png',
  tesla: '/car-logos/tesla.png',
  porsche: '/car-logos/porsche.png',
  lincoln: '/car-logos/lincoln.png',
};

interface PartsHubClientProps {
  initialCategories?: CategoryMeta[];
  initialInventory?: InventoryItem[];
}

export default function PartsHubClient({
  initialCategories,
  initialInventory,
}: PartsHubClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = (initialCategories || []).filter((c) => c.slug !== 'used-auto-parts');
  const inventorySource = useMemo(() => initialInventory || [], [initialInventory]);

  // Read ?search= / ?q= / ?category= URL parameters on load (supports WebSite SearchAction & ad links)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('search') || params.get('q') || '';
    if (qParam.trim()) {
      setSearchQuery(qParam.trim());
    }
    const catParam = (params.get('category') || '').trim().toLowerCase();
    if (catParam && categories.some((c) => c.slug === catParam)) {
      setSelectedCategory(catParam);
    }
    // Run once on initial client mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dynamically derive available makes from real inventory so zero links 404
  const activeMakeLinks = useMemo(() => {
    const map = new Map<
      string,
      { name: string; slug: string; categorySlug: string; count: number; logo?: string }
    >();

    for (const item of inventorySource) {
      const key = item.makeSlug.toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name: item.make,
          slug: item.makeSlug,
          categorySlug: item.categorySlug,
          count: 1,
          logo: MAKE_LOGO_MAP[key],
        });
      } else {
        existing.count += 1;
        // Prefer used-engines hub when available for the make
        if (item.categorySlug === 'used-engines') {
          existing.categorySlug = 'used-engines';
        }
      }
    }

    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [inventorySource]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of inventorySource) {
      counts[item.categorySlug] = (counts[item.categorySlug] || 0) + 1;
    }
    return counts;
  }, [inventorySource]);

  const filteredInventory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventorySource.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.categorySlug === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;

      const haystack = [
        item.partName,
        item.make,
        item.model,
        String(item.year),
        item.id,
        item.categoryName,
        item.engineCode || '',
        item.transmissionCode || '',
        item.oemPartNumber || '',
        item.interchangeNumber || '',
        item.trim || '',
      ]
        .join(' ')
        .toLowerCase();

      return q.split(/\s+/).every((token) => haystack.includes(token));
    });
  }, [inventorySource, selectedCategory, searchQuery]);

  return (
    <div className="space-y-12">
      {/* Category Discovery Grid */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Explore by Category</h2>
            <p className="text-slate-500 text-sm">
              Select a major component family to view certified recycled OEM assemblies
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/${cat.slug}`}
              className="group bg-white rounded-2xl p-5 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 hover:border-blue-500 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-36 w-full rounded-xl overflow-hidden mb-4 bg-slate-100">
                  <Image
                    src={cat.image}
                    alt={cat.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
                  <span className="absolute bottom-3 left-3 text-white font-bold text-base drop-shadow">
                    {cat.shortTitle}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-base mb-1 group-hover:text-blue-600 transition-colors">
                  {cat.title}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                  {cat.heroDescription}
                </p>
              </div>
              <div className="flex items-center text-xs font-semibold text-blue-600 pt-3 border-t border-slate-100">
                <span>Browse {cat.shortTitle} Catalog</span>
                <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dynamic In-Stock Makes Shortcut (Zero 404 Links) */}
      {activeMakeLinks.length > 0 && (
        <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Browse by Vehicle Make</h2>
          <p className="text-slate-500 text-sm mb-6">
            Direct access to verified in-stock recycled OEM assemblies by automaker
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4">
            {activeMakeLinks.map((make) => (
              <Link
                key={make.slug}
                href={`/${make.categorySlug}/${make.slug}`}
                className="flex flex-col items-center p-3 rounded-xl border border-slate-100 hover:border-blue-500 hover:bg-blue-50/40 transition-all text-center group"
              >
                <div className="w-12 h-12 relative mb-2 flex items-center justify-center">
                  {make.logo ? (
                    <Image
                      src={make.logo}
                      alt={`${make.name} logo`}
                      width={40}
                      height={40}
                      className="object-contain max-h-10 group-hover:scale-110 transition-transform"
                    />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 font-bold text-sm flex items-center justify-center">
                      {make.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600">
                  {make.name}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {make.count} {make.count === 1 ? 'part' : 'parts'}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Inventory Explorer & Search */}
      <section>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Live In-Stock Inventory</h2>
            <p className="text-slate-500 text-sm">
              Verified OEM assemblies with donor VIN documentation and compression test records
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search year, make, model, engine, OEM #, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills Filter */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            All Parts ({inventorySource.length})
          </button>
          {categories.map((c) => (
            <button
              type="button"
              key={c.slug}
              onClick={() => setSelectedCategory(c.slug)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                selectedCategory === c.slug
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {c.shortTitle} ({categoryCounts[c.slug] || 0})
            </button>
          ))}
          {(searchQuery || selectedCategory !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="ml-auto text-xs font-semibold text-blue-600 hover:text-blue-800 underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Results Grid */}
        {filteredInventory.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredInventory.map((item) => (
              <InventoryCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200 space-y-6">
            <div className="text-center max-w-xl mx-auto">
              <Layers className="w-10 h-10 text-blue-600 mx-auto mb-2" />
              <h3 className="text-xl font-bold text-slate-900 mb-1">
                No exact online SKU matched{searchQuery.trim() ? ` "${searchQuery.trim()}"` : ''}
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                We source thousands of unlisted OEM assemblies daily from our nationwide dismantling network. Request live availability and pricing right here:
              </p>
            </div>
            <div className="max-w-2xl mx-auto text-left">
              <VehicleQuoteBox
                vehicleDetails={searchQuery.trim() ? { category: searchQuery.trim() } : undefined}
                compact
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
