"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { auth } from '@/app/lib/firebase';
import { CATEGORIES, InventoryItem } from '@/app/data/inventoryData';
import { generateAutoSeo } from '@/lib/inventory/autoSeo';
import {
  Package,
  PlusCircle,
  Search,
  Sparkles,
  Upload,
  Trash2,
  Edit3,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Lock,
  Globe,
  RefreshCw,
  Wand2,
  X,
  FileSpreadsheet,
  Download,
} from 'lucide-react';

function parseCsvRows(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell.trim());
      cell = '';
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((vals) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) rec[h] = vals[idx] ?? '';
    });
    return rec;
  });
}

interface FormState {
  id: string;
  categorySlug: InventoryItem['categorySlug'];
  year: string;
  make: string;
  model: string;
  trim: string;
  partName: string;
  price: string;
  availability: InventoryItem['availability'];
  donorVin: string;
  donorVehicle: string;
  donorMileage: string;
  engineCode: string;
  transmissionCode: string;
  oemPartNumber: string;
  interchangeNumber: string;
  condition: string;
  warranty: string;
  shipping: string;
  image: string;
  fitmentNotes: string;
  seoTitle: string;
  seoDescription: string;
}

const EMPTY_FORM: FormState = {
  id: '',
  categorySlug: 'used-engines',
  year: String(new Date().getFullYear() - 5),
  make: '',
  model: '',
  trim: '',
  partName: '',
  price: '',
  availability: 'In Stock',
  donorVin: '',
  donorVehicle: '',
  donorMileage: '',
  engineCode: '',
  transmissionCode: '',
  oemPartNumber: '',
  interchangeNumber: '',
  condition: 'Grade A — Compression Tested OEM',
  warranty: '6-Month Standard Replacement Warranty',
  shipping: 'Insured Nationwide Freight (3–5 Business Days)',
  image: '',
  fitmentNotes: '',
  seoTitle: '',
  seoDescription: '',
};

const CATEGORY_OPTIONS = Object.values(CATEGORIES);

export default function InventoryPortalClient() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Inventory list state
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listSearch, setListSearch] = useState('');
  const [listCategory, setListCategory] = useState<string>('all');

  // Form & UX state
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCustomSeo, setShowCustomSeo] = useState(false);
  const [vinInput, setVinInput] = useState('');
  const [vinLoading, setVinLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [bulkRows, setBulkRows] = useState<Record<string, string>[]>([]);
  const [bulkFileName, setBulkFileName] = useState('');
  const [bulkImporting, setBulkImporting] = useState(false);
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
    urls?: { product: string; yearModel: string };
  } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Not signed in');
    const token = await current.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }, []);

  const loadInventory = useCallback(async () => {
    setLoadingList(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/portal/inventory', { headers, cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load inventory');
      setItems(data.items || []);
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Error loading inventory.' });
    } finally {
      setLoadingList(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    if (user) {
      loadInventory();
    }
  }, [user, loadInventory]);

  // Live Auto-SEO preview computed as the user types
  const autoSeoPreview = useMemo(() => {
    return generateAutoSeo({
      id: form.id || (editingId ?? 'UAP-AUTO-ID'),
      partName: form.partName || 'Used OEM Engine Assembly',
      categorySlug: form.categorySlug,
      year: Number(form.year) || 2020,
      make: form.make || 'Toyota',
      model: form.model || 'Camry',
      trim: form.trim || undefined,
      engineCode: form.engineCode || undefined,
      transmissionCode: form.transmissionCode || undefined,
      oemPartNumber: form.oemPartNumber || undefined,
      interchangeNumber: form.interchangeNumber || undefined,
      donorMileage: form.donorMileage || undefined,
      condition: form.condition || undefined,
      warranty: form.warranty || undefined,
      shipping: form.shipping || undefined,
      fitmentNotes: form.fitmentNotes || undefined,
    });
  }, [form, editingId]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
    } catch (err: any) {
      setLoginError(err?.message || 'Invalid email or password.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setItems([]);
  };

  const handleDownloadCsvTemplate = () => {
    const headers =
      'year,make,model,partName,categorySlug,price,donorMileage,oemPartNumber,interchangeNumber,donorVin,condition,availability,image,fitmentNotes';
    const row1 =
      '2018,Ford,F-150,"3.5L EcoBoost V6 Engine Assembly",used-engines,3450,"52,000 Miles",HL3Z-6007-A,300-10412,1FTEW1EG8JFA12345,"Grade A — Compression Tested OEM","In Stock",,"Fits 2017-2020 Ford F-150 3.5L EcoBoost Gen 2"';
    const row2 =
      '2017,Nissan,Altima,"2.5L CVT Automatic Transmission",used-transmissions,1450,"64,000 Miles",31020-3VX0A,400-09876,1N4AL3AP9HC123456,"Grade A — Bench Tested OEM","In Stock",,"Matches JF016E CVT — verify VIN before install"';
    const blob = new Blob([[headers, row1, row2].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'inventory-template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleBulkCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCsvRows(text);
      setBulkRows(parsed);
      setBulkFileName(file.name);
      if (parsed.length === 0) {
        setToast({
          type: 'error',
          message: 'No data rows found in CSV. Use the template headers.',
        });
      }
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Could not read CSV file.' });
    }
    e.target.value = '';
  };

  const handleBulkImport = async () => {
    if (bulkRows.length === 0) return;
    setBulkImporting(true);
    setToast(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/portal/inventory/bulk', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: bulkRows.slice(0, 100) }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Bulk CSV import failed');
      }
      setToast({
        type: 'success',
        message: `Imported ${data.importedCount} part(s) with Auto-SEO, sitemap & Google Merchant feed updated${
          data.skippedCount ? ` (${data.skippedCount} skipped)` : ''
        }!`,
      });
      setBulkRows([]);
      setBulkFileName('');
      await loadInventory();
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Bulk CSV import failed.' });
    } finally {
      setBulkImporting(false);
    }
  };

  const handleDecodeVin = async () => {
    const cleanVin = vinInput.trim().toUpperCase();
    if (cleanVin.length !== 17) {
      setToast({ type: 'error', message: 'Enter a valid 17-character VIN to auto-fill.' });
      return;
    }

    setVinLoading(true);
    setToast(null);
    try {
      const res = await fetch('/api/car-guide/decode-vin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vin: cleanVin }),
      });
      const data = await res.json();
      const decoded = data.decoded || data;
      if (!res.ok || (!decoded.make && !decoded.model)) {
        throw new Error(data.error || 'Could not decode that VIN.');
      }

      const engineStr = [
        decoded.displacementL ? `${decoded.displacementL}L` : '',
        decoded.engineCylinders ? `${decoded.engineCylinders}-Cyl` : '',
        decoded.fuelTypePrimary && decoded.fuelTypePrimary !== 'Gasoline'
          ? decoded.fuelTypePrimary
          : '',
      ]
        .filter(Boolean)
        .join(' ');

      const donorSummary = [decoded.modelYear, decoded.make, decoded.model, decoded.trim]
        .filter(Boolean)
        .join(' ');

      setForm((prev) => ({
        ...prev,
        donorVin: cleanVin,
        year: decoded.modelYear ? String(decoded.modelYear) : prev.year,
        make: decoded.make || prev.make,
        model: decoded.model || prev.model,
        trim: decoded.trim || prev.trim,
        engineCode: engineStr || prev.engineCode,
        transmissionCode: decoded.transmissionStyle || prev.transmissionCode,
        donorVehicle: donorSummary || prev.donorVehicle,
      }));

      setToast({
        type: 'success',
        message: `VIN Decoded: ${donorSummary}${engineStr ? ` (${engineStr})` : ''}`,
      });
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'VIN decode failed.' });
    } finally {
      setVinLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    setToast(null);
    try {
      const headers = await getAuthHeaders();
      const fd = new FormData();
      fd.append('image', file);

      const res = await fetch('/api/portal/inventory/upload', {
        method: 'POST',
        headers,
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.imageUrl) {
        throw new Error(data.error || 'Upload failed.');
      }
      setForm((prev) => ({ ...prev, image: data.imageUrl }));
      setToast({ type: 'success', message: 'Image uploaded to S3 successfully.' });
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Image upload failed.' });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmitPart = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/portal/inventory', {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...form,
          id: editingId || form.id.trim() || undefined,
          year: Number(form.year),
          price: Number(form.price),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish part.');

      setToast({
        type: 'success',
        message: editingId
          ? `Updated ${data.item.id} and refreshed SEO pages + sitemap.xml!`
          : `Published ${data.item.id}! Auto-SEO pages & sitemap.xml are now live.`,
        urls: {
          product: data.seoUrls.product,
          yearModel: data.seoUrls.yearModel,
        },
      });

      setForm(EMPTY_FORM);
      setEditingId(null);
      setVinInput('');
      setShowCustomSeo(false);
      await loadInventory();
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleEditClick = (item: InventoryItem) => {
    setEditingId(item.id);
    setForm({
      id: item.id,
      categorySlug: item.categorySlug,
      year: String(item.year),
      make: item.make,
      model: item.model,
      trim: item.trim || '',
      partName: item.partName,
      price: String(item.price),
      availability: item.availability,
      donorVin: item.donorVin || '',
      donorVehicle: item.donorVehicle || '',
      donorMileage: item.donorMileage || '',
      engineCode: item.engineCode || '',
      transmissionCode: item.transmissionCode || '',
      oemPartNumber: item.oemPartNumber || '',
      interchangeNumber: item.interchangeNumber || '',
      condition: item.condition || '',
      warranty: item.warranty || '',
      shipping: item.shipping || '',
      image: item.image || '',
      fitmentNotes: item.fitmentNotes || '',
      seoTitle: item.seoTitle || '',
      seoDescription: item.seoDescription || '',
    });
    setShowCustomSeo(Boolean(item.seoTitle || item.seoDescription));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSold = async (item: InventoryItem) => {
    const nextStatus: InventoryItem['availability'] =
      item.availability === 'In Stock' ? 'Sold' : 'In Stock';
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/portal/inventory', {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, availability: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update availability.');
      await loadInventory();
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Status update failed.' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm(`Remove stock item ${id} from live inventory and sitemap?`)) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/portal/inventory?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      if (editingId === id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      setToast({ type: 'success', message: `Removed ${id} and updated sitemap.xml.` });
      await loadInventory();
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Delete failed.' });
    }
  };

  const filteredItems = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return items.filter((item) => {
      const catOk = listCategory === 'all' || item.categorySlug === listCategory;
      const searchOk =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.make.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.partName.toLowerCase().includes(q) ||
        String(item.year).includes(q) ||
        (item.oemPartNumber || '').toLowerCase().includes(q) ||
        (item.interchangeNumber || '').toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [items, listSearch, listCategory]);

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-slate-50">
        <div className="text-slate-500 text-sm font-medium">Checking session…</div>
      </div>
    );
  }

  // Firebase Auth Gate (same credentials as /zen & /zen2)
  if (!user) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-[#023047] text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Inventory &amp; Auto-SEO Portal</h1>
              <p className="text-xs text-slate-500">Sign in with your Firebase admin account</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@usausedautopart.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {loginError && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 px-4 rounded-xl bg-[#023047] hover:bg-[#034262] text-white font-bold text-sm transition-colors disabled:opacity-50"
            >
              {loginLoading ? 'Signing in…' : 'Sign In to Inventory Portal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const portalCount = items.filter((i) => i.source === 'firebase').length;
  const inStockCount = items.filter((i) => i.availability === 'In Stock').length;

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Top Portal Bar */}
      <div className="bg-[#023047] text-white py-6 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-blue-300 font-semibold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-SEO Inventory Manager</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Inventory Portal
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/80 mt-0.5">
              Signed in as {user.email} • Adding a part automatically creates SEO pages, Product JSON-LD, and updates sitemap.xml
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/parts"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              View Live Catalog
            </Link>
            <Link
              href="/sitemap.xml"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Sitemap.xml
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 text-xs font-semibold border border-red-400/30 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <p className="text-xs text-slate-500 font-medium">Total Live Parts</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{items.length}</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <p className="text-xs text-slate-500 font-medium">In Stock Now</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{inStockCount}</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <p className="text-xs text-slate-500 font-medium">Added via Portal (Firebase)</p>
            <p className="text-2xl font-black text-blue-700 mt-1">{portalCount}</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <p className="text-xs text-slate-500 font-medium">Auto-SEO &amp; Sitemap</p>
            <p className="text-sm font-bold text-emerald-700 mt-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Active (On-Demand ISR)
            </p>
          </div>
        </div>

        {/* Status Toast Banner */}
        {toast && (
          <div
            className={`rounded-xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <div className="flex items-start gap-2.5 text-sm font-medium">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p>{toast.message}</p>
                {toast.urls && (
                  <div className="flex flex-wrap gap-3 mt-1.5 text-xs">
                    <Link
                      href={toast.urls.product}
                      target="_blank"
                      className="font-bold text-blue-700 underline inline-flex items-center gap-1"
                    >
                      Open Product Page ({toast.urls.product})
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                    <Link
                      href={toast.urls.yearModel}
                      target="_blank"
                      className="font-bold text-blue-700 underline inline-flex items-center gap-1"
                    >
                      Open SEO Vehicle Hub ({toast.urls.yearModel})
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="self-end sm:self-center p-1 hover:bg-black/5 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Bulk CSV Import Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Bulk CSV Import (Up to 100 Parts / Upload)
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Upload a CSV spreadsheet to publish dozens of SKU pages at once — automatically creates Product JSON-LD, updates sitemap.xml &amp; Google Merchant feed, and pings IndexNow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadCsvTemplate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV Template
              </button>

              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                Choose CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleBulkCsvFile}
                  className="hidden"
                />
              </label>

              {bulkRows.length > 0 && (
                <button
                  type="button"
                  disabled={bulkImporting}
                  onClick={handleBulkImport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-xs font-bold shadow transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {bulkImporting
                    ? 'Importing…'
                    : `Import ${Math.min(bulkRows.length, 100)} Parts with Auto-SEO`}
                </button>
              )}
            </div>
          </div>

          {bulkRows.length > 0 && (
            <p className="mt-3 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              Loaded <strong>{bulkFileName}</strong> — Found <strong>{bulkRows.length}</strong> row(s) ready to import
              {bulkRows.length > 100 ? ' (first 100 will be imported in this batch)' : ''}.
            </p>
          )}
        </div>

        {/* Main 2-Column Add Part + Live Auto-SEO Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Add / Edit Part Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? `Editing Part: ${editingId}` : 'Add New Part to Inventory'}
                </h2>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                    setShowCustomSeo(false);
                  }}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {/* 1-Click NHTSA VIN Auto-Fill Bar */}
            <div className="mb-5 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
              <label className="block text-xs font-bold text-blue-900 mb-1.5 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-blue-600" />
                1-Click Donor VIN Auto-Fill (NHTSA)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={17}
                  value={vinInput}
                  onChange={(e) => setVinInput(e.target.value.toUpperCase())}
                  placeholder="Paste 17-character donor VIN (e.g. 4T1B11HK1JU123456)"
                  className="flex-1 px-3 py-2 rounded-lg border border-blue-200 bg-white text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleDecodeVin}
                  disabled={vinLoading}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors disabled:opacity-50 shrink-0"
                >
                  {vinLoading ? 'Decoding…' : 'Decode VIN'}
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitPart} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.categorySlug}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        categorySlug: e.target.value as InventoryItem['categorySlug'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Availability
                  </label>
                  <select
                    value={form.availability}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        availability: e.target.value as InventoryItem['availability'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="In Stock">In Stock</option>
                    <option value="Quote Required">Quote Required</option>
                    <option value="Sold">Sold</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Year <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={1950}
                    max={2030}
                    value={form.year}
                    onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))}
                    placeholder="2020"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Make <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.make}
                    onChange={(e) => setForm((p) => ({ ...p, make: e.target.value }))}
                    placeholder="Toyota"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Model <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.model}
                    onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
                    placeholder="Camry"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Trim</label>
                  <input
                    type="text"
                    value={form.trim}
                    onChange={(e) => setForm((p) => ({ ...p, trim: e.target.value }))}
                    placeholder="SE / XLT"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Part Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.partName}
                    onChange={(e) => setForm((p) => ({ ...p, partName: e.target.value }))}
                    placeholder="e.g. 2.5L 4-Cylinder Engine Assembly"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (USD) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="1850"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Donor Mileage
                  </label>
                  <input
                    type="text"
                    value={form.donorMileage}
                    onChange={(e) => setForm((p) => ({ ...p, donorMileage: e.target.value }))}
                    placeholder="e.g. 48,200 miles"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hollander Interchange #
                  </label>
                  <input
                    type="text"
                    value={form.interchangeNumber}
                    onChange={(e) => setForm((p) => ({ ...p, interchangeNumber: e.target.value }))}
                    placeholder="e.g. 300-10412"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    OEM Part #
                  </label>
                  <input
                    type="text"
                    value={form.oemPartNumber}
                    onChange={(e) => setForm((p) => ({ ...p, oemPartNumber: e.target.value }))}
                    placeholder="e.g. 19000-25010"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Engine Code / Spec
                  </label>
                  <input
                    type="text"
                    value={form.engineCode}
                    onChange={(e) => setForm((p) => ({ ...p, engineCode: e.target.value }))}
                    placeholder="e.g. 2.5L A25A-FKS"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Transmission Code
                  </label>
                  <input
                    type="text"
                    value={form.transmissionCode}
                    onChange={(e) => setForm((p) => ({ ...p, transmissionCode: e.target.value }))}
                    placeholder="e.g. 8-Speed Auto"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Stock ID (auto if blank)
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingId)}
                    value={form.id}
                    onChange={(e) => setForm((p) => ({ ...p, id: e.target.value.toUpperCase() }))}
                    placeholder="Auto-generated"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono uppercase disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Condition</label>
                  <input
                    type="text"
                    value={form.condition}
                    onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Warranty</label>
                  <input
                    type="text"
                    value={form.warranty}
                    onChange={(e) => setForm((p) => ({ ...p, warranty: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Photo Upload + URL */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  Part Photo (Upload to S3 or Paste URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer transition-colors shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'Uploading…' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                    placeholder="/part-images/... or https://... (leave blank for category default)"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {form.image && (
                  <div className="flex items-center gap-3 pt-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.image}
                      alt="Uploaded part preview"
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white"
                    />
                    <span className="text-[11px] text-slate-500 break-all">{form.image}</span>
                  </div>
                )}
              </div>

              {/* Fitment Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fitment Notes &amp; Description{' '}
                  <span className="text-slate-400 font-normal">(auto-generated for SEO if left blank)</span>
                </label>
                <textarea
                  rows={3}
                  value={form.fitmentNotes}
                  onChange={(e) => setForm((p) => ({ ...p, fitmentNotes: e.target.value }))}
                  placeholder={autoSeoPreview.fitmentNotes}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Optional Custom SEO Overrides */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCustomSeo((v) => !v)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  {showCustomSeo ? '▾ Hide Custom SEO Overrides' : '▸ Customize SEO Title & Meta Description (Auto-SEO active)'}
                </button>

                {showCustomSeo && (
                  <div className="mt-3 space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Custom SEO Title (leave blank for Auto-SEO)
                      </label>
                      <input
                        type="text"
                        value={form.seoTitle}
                        onChange={(e) => setForm((p) => ({ ...p, seoTitle: e.target.value }))}
                        placeholder={autoSeoPreview.seoTitle}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Custom Meta Description (leave blank for Auto-SEO)
                      </label>
                      <textarea
                        rows={2}
                        value={form.seoDescription}
                        onChange={(e) => setForm((p) => ({ ...p, seoDescription: e.target.value }))}
                        placeholder={autoSeoPreview.seoDescription}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-colors disabled:opacity-50"
              >
                {saving
                  ? 'Publishing & Updating SEO…'
                  : editingId
                  ? 'Save Changes & Refresh Auto-SEO'
                  : 'Publish Part & Generate Auto-SEO Pages'}
              </button>
            </form>
          </div>

          {/* Right: Live Auto-SEO & Google Preview Panel */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900">Live Auto-SEO Preview</h2>
              </div>

              {/* Google SERP Preview */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate">
                    https://usausedautopart.com{autoSeoPreview.urls.product}
                  </span>
                </div>
                <div className="text-base font-semibold text-[#1a0dab] leading-snug">
                  {(form.seoTitle || autoSeoPreview.seoTitle)} | USA Used Auto Parts
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {form.seoDescription || autoSeoPreview.seoDescription}
                </p>
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                  <span>Title: {(form.seoTitle || autoSeoPreview.seoTitle).length} chars</span>
                  <span>Desc: {(form.seoDescription || autoSeoPreview.seoDescription).length}/160 chars</span>
                </div>
              </div>

              {/* Auto-Created Pages & Schema Checklist */}
              <div className="mt-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Auto-Published SEO Assets on Save
                </h3>
                <ul className="space-y-2 text-xs text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Product Page:</strong>{' '}
                      <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                        {autoSeoPreview.urls.product}
                      </code>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Year/Model Landing Page:</strong>{' '}
                      <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                        {autoSeoPreview.urls.yearModel}
                      </code>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Make &amp; Model Hubs:</strong>{' '}
                      <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                        {autoSeoPreview.urls.make}
                      </code>{' '}
                      &amp;{' '}
                      <code className="text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
                        {autoSeoPreview.urls.model}
                      </code>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Structured Data:</strong> Auto{' '}
                      <code className="text-[11px] bg-slate-100 px-1 rounded">Product</code>,{' '}
                      <code className="text-[11px] bg-slate-100 px-1 rounded">OfferShippingDetails</code>,{' '}
                      <code className="text-[11px] bg-slate-100 px-1 rounded">MerchantReturnPolicy</code>, &amp;{' '}
                      <code className="text-[11px] bg-slate-100 px-1 rounded">BreadcrumbList</code> JSON-LD
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Instant Indexing Prep:</strong> Added to <code>/sitemap.xml</code> with current timestamp + ISR cache revalidated immediately
                    </span>
                  </li>
                </ul>

                <div className="pt-2">
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">Auto-Generated Keywords</p>
                  <div className="flex flex-wrap gap-1.5">
                    {autoSeoPreview.seoKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Inventory Manager Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Manage Live Inventory ({filteredItems.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  placeholder="Search ID, make, model, part…"
                  className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <select
                value={listCategory}
                onChange={(e) => setListCategory(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.shortTitle}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={loadInventory}
                disabled={loadingList}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-3">Part &amp; Vehicle</th>
                  <th className="py-3 px-3">Stock ID</th>
                  <th className="py-3 px-3">Price</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image || '/cardmpageengine.jpg'}
                          alt={item.partName}
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                        />
                        <div>
                          <div className="font-bold text-slate-900">
                            {item.year} {item.make} {item.model} — {item.partName}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            <span>{item.categoryName}</span>
                            <span>•</span>
                            <span
                              className={`px-1.5 py-0.2 rounded font-semibold ${
                                item.source === 'firebase'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.source === 'firebase' ? 'Portal' : 'Base Catalog'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                      {item.id}
                    </td>
                    <td className="py-3 px-3 font-bold text-blue-700 whitespace-nowrap">
                      {item.priceFormatted}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleSold(item)}
                        title="Click to toggle In Stock / Sold"
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                          item.availability === 'In Stock'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : item.availability === 'Sold'
                            ? 'bg-red-100 text-red-700 hover:bg-red-200'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                      >
                        {item.availability}
                      </button>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/parts/${item.id}`}
                          target="_blank"
                          title="View live SEO page"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleEditClick(item)}
                          title="Edit part"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          title="Delete part"
                          className="p-1.5 rounded-lg text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredItems.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No matching inventory items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
