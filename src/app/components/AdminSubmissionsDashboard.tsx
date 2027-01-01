'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { signInWithEmailAndPassword, onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { RefreshCw, Trash2, Download, Search, Calendar, Copy, Eye, EyeOff, Link2 } from 'lucide-react';
import Card from './Ui/Card';

interface AdminSubmissionsDashboardProps {
  collection: 'submissions' | 'submissionsv2';
  title?: string;
}

interface FetchOptions {
  startDate?: string;
  endDate?: string;
  limit?: number;
}

const GADS_CONV_NAME_KEY = 'zen_gads_conversion_name';

function toDateInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatGoogleAdsTimestamp(rawDate: any, addSeconds = 0): string {
  let ms: number;
  if (rawDate?.seconds) {
    ms = Number(rawDate.seconds) * 1000;
  } else if (typeof rawDate === 'string' && rawDate) {
    const parsed = Date.parse(rawDate);
    ms = Number.isNaN(parsed) ? Date.now() : parsed;
  } else {
    ms = Date.now();
  }
  const date = new Date(ms + addSeconds * 1000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day} ${hour}:${map.minute}:${map.second}`;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, lines: string[]) {
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function isOnlineReservationLead(s: any): boolean {
  return String(s.searchedPartFormatted || '').startsWith('[ONLINE ORDER RESERVATION');
}

export default function AdminSubmissionsDashboard({
  collection,
  title = 'Admin Dashboard',
}: AdminSubmissionsDashboardProps) {
  const [userData, setUserData] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Server-side Firestore read controls (saves Firebase reads!)
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [fetchLimit, setFetchLimit] = useState(50);
  const [lastRefreshed, setLastRefreshed] = useState('');

  // Instant client-side filters (0 Firebase reads)
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'gclid' | 'chatbot' | 'reservation'>('all');

  // Selection & Google Ads Offline Conversion export
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [conversionName, setConversionName] = useState('Import Qualified Leads');
  const [exportScope, setExportScope] = useState<'approved' | 'all'>('approved');
  const [showAutoSync, setShowAutoSync] = useState(false);
  const [autoSyncLoading, setAutoSyncLoading] = useState(false);
  const [showFeedPassword, setShowFeedPassword] = useState(false);
  const [feedConfig, setFeedConfig] = useState<{
    configured: boolean;
    feedUrl: string;
    username: string;
    password: string;
  } | null>(null);

  const logoutTimerRef = useRef<NodeJS.Timeout | null>(null);
  const latestQueryRef = useRef<{ startDate: string; endDate: string; limit: number }>({
    startDate: '',
    endDate: '',
    limit: 50,
  });

  const getSubmissionsUrl = collection === 'submissionsv2' ? '/api/getSubmissionsv2' : '/api/getSubmissions';
  const updateStatusUrl = collection === 'submissionsv2' ? '/api/updateSubmissionStatusv2' : '/api/updateSubmissionStatus';
  const uploadImageUrl = collection === 'submissionsv2' ? '/api/uploadImagev2' : '/api/uploadImage';
  const deleteUrl = '/api/deleteSubmissions';

  const clearTimers = useCallback(() => {
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
  }, []);

  const handleLogout = useCallback(() => {
    setLoading(true);
    auth.signOut()
      .then(() => {
        toast.info('Logged out');
        setIsLoggedIn(false);
        setUserData([]);
        setSelectedIds(new Set());
        setFeedConfig(null);
        setShowAutoSync(false);
        setShowFeedPassword(false);
        localStorage.removeItem('isLoggedIn');
        clearTimers();
      })
      .catch((err) => {
        console.error('Logout error:', err);
      })
      .finally(() => setLoading(false));
  }, [clearTimers]);

  const resetLogoutTimer = useCallback(() => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    logoutTimerRef.current = setTimeout(handleLogout, 2 * 60 * 60 * 1000);
  }, [handleLogout]);

  const getAuthHeaders = useCallback(async (includeJson = false): Promise<Record<string, string>> => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Session expired — please sign in again.');
    }
    const idToken = await currentUser.getIdToken();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${idToken}`,
    };
    if (includeJson) {
      headers['Content-Type'] = 'application/json';
    }
    return headers;
  }, []);

  const fetchData = useCallback(
    async (opts?: FetchOptions) => {
      if (!auth.currentUser) return;
      const nextStart = opts?.startDate !== undefined ? opts.startDate : latestQueryRef.current.startDate;
      const nextEnd = opts?.endDate !== undefined ? opts.endDate : latestQueryRef.current.endDate;
      const nextLimit = opts?.limit !== undefined ? opts.limit : latestQueryRef.current.limit;
      latestQueryRef.current = { startDate: nextStart, endDate: nextEnd, limit: nextLimit };

      setLoading(true);
      try {
        const headers = await getAuthHeaders(false);
        const params = new URLSearchParams();
        params.set('limit', String(nextLimit));
        if (nextStart) params.set('startDate', nextStart);
        if (nextEnd) params.set('endDate', nextEnd);
        params.set('timestamp', String(Date.now()));

        const response = await fetch(`${getSubmissionsUrl}?${params.toString()}`, { headers });
        const data = await response.json();
        if (response.ok) {
          const sortedData = (data.submissions || []).sort((a: any, b: any) => {
            const dateA = a.createdAt?.seconds ? new Date(a.createdAt.seconds * 1000).getTime() : 0;
            const dateB = b.createdAt?.seconds ? new Date(b.createdAt.seconds * 1000).getTime() : 0;
            return dateB - dateA;
          });
          setUserData(sortedData);
          setSelectedIds(new Set());
          setLastRefreshed(new Date().toLocaleTimeString());
        } else {
          toast.error(data.error || data.message || 'Error fetching submissions');
        }
      } catch (err) {
        console.error('Error in fetchData:', err);
        toast.error('Failed to load leads');
      } finally {
        setLoading(false);
      }
    },
    [getSubmissionsUrl, getAuthHeaders]
  );

  useEffect(() => {
    setIsMounted(true);
    const savedConvName = localStorage.getItem(GADS_CONV_NAME_KEY);
    if (savedConvName === 'Qualified lead') {
      setConversionName('Import Qualified Leads');
      localStorage.setItem(GADS_CONV_NAME_KEY, 'Import Qualified Leads');
    } else if (savedConvName) {
      setConversionName(savedConvName);
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setIsLoggedIn(true);
        localStorage.setItem('isLoggedIn', 'true');
        fetchData({ startDate: '', endDate: '', limit: 50 });
        resetLogoutTimer();
      } else {
        setIsLoggedIn(false);
        localStorage.removeItem('isLoggedIn');
        setUserData([]);
        setSelectedIds(new Set());
      }
      setAuthReady(true);
    });

    return () => {
      unsubscribe();
      clearTimers();
    };
  }, [fetchData, resetLogoutTimer, clearTimers]);

  useEffect(() => {
    if (isLoggedIn) {
      resetLogoutTimer();
      const events = ['click', 'mousemove', 'keydown'];
      const onUserActivity = () => resetLogoutTimer();
      events.forEach((event) => window.addEventListener(event, onUserActivity));
      return () => {
        events.forEach((event) => window.removeEventListener(event, onUserActivity));
      };
    }
  }, [isLoggedIn, resetLogoutTimer]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Login successful!');
      setIsLoggedIn(true);
      localStorage.setItem('isLoggedIn', 'true');
      resetLogoutTimer();
      setPassword('');
    } catch (err: any) {
      setError(err.message);
      toast.error('Login failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Optimistic update: 0 extra Firestore reads!
  const handleStatusChange = async (submissionId: string, status: string) => {
    try {
      const headers = await getAuthHeaders(true);
      const response = await fetch(updateStatusUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ id: submissionId, status }),
      });
      if (response.ok) {
        const convertedAt = status === 'Approved' ? new Date().toISOString() : undefined;
        setUserData((prev) =>
          prev.map((s: any) =>
            s.id === submissionId
              ? { ...s, status, ...(convertedAt ? { convertedAt } : {}) }
              : s
          )
        );
        toast.success(`Status updated to ${status}!`);
      } else {
        const errData = await response.json().catch(() => ({}));
        toast.error(errData.error || 'Failed to update status');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error updating status');
    }
  };

  const handleSaleValueSave = async (submissionId: string, saleValue: number | null) => {
    try {
      const headers = await getAuthHeaders(true);
      const response = await fetch(updateStatusUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ id: submissionId, saleValue }),
      });
      if (response.ok) {
        setUserData((prev) =>
          prev.map((s: any) => (s.id === submissionId ? { ...s, saleValue } : s))
        );
        toast.success(saleValue != null ? `Sale value saved ($${saleValue})` : 'Sale value cleared');
      } else {
        const errData = await response.json().catch(() => ({}));
        toast.error(errData.error || 'Failed to save sale value');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error saving sale value');
    }
  };

  const handlePartInfoSave = async (
    submissionId: string,
    newPartInfo: string
  ): Promise<boolean> => {
    const trimmed = newPartInfo.trim();
    if (!trimmed) {
      toast.error('Part information cannot be empty');
      return false;
    }
    try {
      const headers = await getAuthHeaders(true);
      const response = await fetch(updateStatusUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ id: submissionId, searchedPartFormatted: trimmed }),
      });
      if (response.ok) {
        setUserData((prev) =>
          prev.map((s: any) =>
            s.id === submissionId ? { ...s, searchedPartFormatted: trimmed } : s
          )
        );
        toast.success('Part information updated!');
        return true;
      }
      const errData = await response.json().catch(() => ({}));
      toast.error(errData.error || 'Failed to update part information');
      return false;
    } catch (err: any) {
      toast.error(err?.message || 'Error updating part information');
      return false;
    }
  };

  const handleDeleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    const confirmed = window.confirm(
      `Permanently delete ${ids.length} lead${ids.length === 1 ? '' : 's'} from Firebase? This cannot be undone.`
    );
    if (!confirmed) return;

    const currentUser = auth.currentUser;
    if (!currentUser) {
      toast.error('Session expired — please click Logout and sign back in to delete leads.');
      return;
    }

    setDeleting(true);
    try {
      const idToken = await currentUser.getIdToken();
      const response = await fetch(deleteUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ ids }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(data.error || 'Failed to delete leads');
        return;
      }

      const deletedSet = new Set(ids);
      setUserData((prev) => prev.filter((s: any) => !deletedSet.has(s.id)));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.delete(id);
        return next;
      });
      toast.success(`Deleted ${data.deletedCount ?? ids.length} lead(s)`);
    } catch (err: any) {
      console.error('Error deleting leads:', err);
      toast.error(err.message || 'Error deleting leads');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Date preset helpers
  const applyPreset = (preset: 'today' | '7d' | '30d' | 'latest50') => {
    const today = new Date();
    if (preset === 'today') {
      const d = toDateInputValue(today);
      setStartDate(d);
      setEndDate(d);
      setFetchLimit(250);
      fetchData({ startDate: d, endDate: d, limit: 250 });
    } else if (preset === '7d') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      const s = toDateInputValue(start);
      const e = toDateInputValue(today);
      setStartDate(s);
      setEndDate(e);
      setFetchLimit(250);
      fetchData({ startDate: s, endDate: e, limit: 250 });
    } else if (preset === '30d') {
      const start = new Date(today);
      start.setDate(today.getDate() - 29);
      const s = toDateInputValue(start);
      const e = toDateInputValue(today);
      setStartDate(s);
      setEndDate(e);
      setFetchLimit(500);
      fetchData({ startDate: s, endDate: e, limit: 500 });
    } else {
      setStartDate('');
      setEndDate('');
      setFetchLimit(50);
      fetchData({ startDate: '', endDate: '', limit: 50 });
    }
  };

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return userData.filter((s: any) => {
      const normalizedStatus = s.status || 'Pending';
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false;

      if (sourceFilter === 'gclid' && !(s.gclid || s.attribution?.gclid)) return false;
      if (sourceFilter === 'chatbot' && s.source !== 'chatbot') return false;
      if (sourceFilter === 'reservation' && !isOnlineReservationLead(s)) return false;

      if (q) {
        const haystack = [
          s.name,
          s.contact,
          s.email,
          s.orderId,
          s.zipCode,
          s.searchedPartFormatted,
          s.gclid,
          s.attribution?.gclid,
          s.channel,
          s.attribution?.channel,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [userData, searchQuery, statusFilter, sourceFilter]);

  const allApprovedLeads = useMemo(
    () => filteredLeads.filter((s: any) => s.status === 'Approved'),
    [filteredLeads]
  );

  const totalSalesValue = useMemo(
    () =>
      filteredLeads.reduce((sum: number, s: any) => {
        const v = Number(s.saleValue);
        return !Number.isNaN(v) && v > 0 ? sum + v : sum;
      }, 0),
    [filteredLeads]
  );

  const gclidLeads = useMemo(
    () => filteredLeads.filter((s: any) => Boolean(s.gclid || s.attribution?.gclid)),
    [filteredLeads]
  );

  const approvedGclidLeads = useMemo(
    () => gclidLeads.filter((s: any) => s.status === 'Approved'),
    [gclidLeads]
  );

  const handleSelectAllVisible = () => {
    if (filteredLeads.length === 0) return;
    setSelectedIds(new Set(filteredLeads.map((s: any) => s.id)));
  };

  const formatDate = (timestamp: any) => {
    if (timestamp?.seconds) {
      return new Date(timestamp.seconds * 1000).toLocaleString();
    }
    return 'N/A';
  };

  const handleExportLeadsCsv = () => {
    const baseLeads =
      selectedIds.size > 0
        ? userData.filter((s: any) => selectedIds.has(s.id))
        : filteredLeads;

    if (baseLeads.length === 0) {
      toast.info('No leads to export.');
      return;
    }

    const lines: string[] = [
      'Date,Order ID,Status,Sale Value USD,Name,Phone,Email,ZIP,Part,Channel,Source,GCLID,Campaign,Keyword,Landing Page',
    ];

    for (const s of baseLeads) {
      const ch = s.channel || s.attribution?.channel || '';
      const gclid = s.gclid || s.attribution?.gclid || '';
      const camp = s.utm_campaign || s.attribution?.utm_campaign || '';
      const term = s.utm_term || s.attribution?.utm_term || '';
      const landing = s.attribution?.landingPage || '';
      const hasValue = s.saleValue != null && Number(s.saleValue) > 0;

      lines.push(
        [
          escapeCsvCell(formatDate(s.createdAt)),
          escapeCsvCell(s.orderId),
          escapeCsvCell(s.status || 'Pending'),
          escapeCsvCell(hasValue ? Number(s.saleValue).toFixed(2) : ''),
          escapeCsvCell(s.name),
          escapeCsvCell(s.contact),
          escapeCsvCell(s.email),
          escapeCsvCell(s.zipCode),
          escapeCsvCell(s.searchedPartFormatted),
          escapeCsvCell(ch),
          escapeCsvCell(s.source || ''),
          escapeCsvCell(gclid),
          escapeCsvCell(camp),
          escapeCsvCell(term),
          escapeCsvCell(landing),
        ].join(',')
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(`leads-export-${today}.csv`, lines);
    toast.success(`Exported ${baseLeads.length} lead(s) to CSV!`);
  };

  const handleExportGoogleAdsCsv = () => {
    const pool =
      selectedIds.size > 0
        ? userData.filter((s: any) => selectedIds.has(s.id) && Boolean(s.gclid || s.attribution?.gclid))
        : gclidLeads;
    const targetLeads = exportScope === 'approved'
      ? pool.filter((s: any) => s.status === 'Approved')
      : pool;

    if (targetLeads.length === 0) {
      toast.info(
        "Approved leads must have a GCLID (from a Google Ads click) for Google Ads Offline Upload — use 'Export Leads CSV' for all leads."
      );
      return;
    }

    const nameToUse = conversionName.trim() || 'Import Qualified Leads';
    localStorage.setItem(GADS_CONV_NAME_KEY, nameToUse);

    const lines: string[] = [
      'Parameters:TimeZone=America/New_York',
      'Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency',
    ];

    for (const s of targetLeads) {
      const gclid = s.gclid || s.attribution?.gclid || '';
      const convTime = s.convertedAt
        ? formatGoogleAdsTimestamp(s.convertedAt, 0)
        : formatGoogleAdsTimestamp(s.createdAt, 60);
      const hasValue = s.saleValue != null && Number(s.saleValue) > 0;
      const convValue = hasValue ? Number(s.saleValue).toFixed(2) : '';
      const convCurrency = hasValue ? 'USD' : '';
      lines.push(
        [
          escapeCsvCell(gclid),
          escapeCsvCell(nameToUse),
          escapeCsvCell(convTime),
          escapeCsvCell(convValue),
          escapeCsvCell(convCurrency),
        ].join(',')
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    downloadCsv(`google-ads-offline-conversions-${today}.csv`, lines);
    toast.success(`Exported ${targetLeads.length} conversion(s) for Google Ads upload!`);
  };

  const handleToggleAutoSync = async () => {
    const nextOpen = !showAutoSync;
    setShowAutoSync(nextOpen);
    if (nextOpen && !feedConfig) {
      setAutoSyncLoading(true);
      try {
        const headers = await getAuthHeaders(false);
        const res = await fetch('/api/zen/ads-feed-config', { headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(data.error || 'Failed to load auto-sync credentials');
          return;
        }
        setFeedConfig({
          configured: Boolean(data.configured),
          feedUrl: String(
            data.feedUrl || 'https://usausedautopart.com/api/feeds/google-ads-conversions.csv'
          ),
          username: String(data.username || 'googleads'),
          password: String(data.password || ''),
        });
      } catch (err: any) {
        toast.error(err?.message || 'Error loading auto-sync credentials');
      } finally {
        setAutoSyncLoading(false);
      }
    }
  };

  const copyToClipboard = async (label: string, value: string) => {
    if (!value) {
      toast.error(`${label} is not available`);
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied!`);
    } catch {
      toast.error(`Could not copy ${label}`);
    }
  };

  const baseFeedUrl =
    feedConfig?.feedUrl || 'https://usausedautopart.com/api/feeds/google-ads-conversions.csv';
  const trimmedConvName = conversionName.trim();
  const scheduledFeedUrl =
    trimmedConvName && trimmedConvName !== 'Import Qualified Leads'
      ? `${baseFeedUrl}?conversionName=${encodeURIComponent(trimmedConvName)}`
      : baseFeedUrl;

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    submissionId: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const maxSizeMB = 5;
      if (file.size / 1024 / 1024 > maxSizeMB) {
        toast.error(`Image too large. Max ${maxSizeMB}MB allowed.`);
        return;
      }

      const formData = new FormData();
      formData.append('partImage', file);

      const uploadRes = await fetch(`/api/getImageUrl/${submissionId}`, {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        const errText = await uploadRes.text().catch(() => null);
        throw new Error(errText || 'Image upload to S3 failed');
      }

      const { imageUrl } = await uploadRes.json();
      if (!imageUrl) throw new Error('No imageUrl returned from S3 upload');

      toast.success('Image uploaded to the Order!');

      const updateRes = await fetch(uploadImageUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: submissionId, imageUrl }),
      });

      const updateData = await updateRes.json();
      if (!updateRes.ok) {
        throw new Error(updateData.error || 'Failed to update submission with image URL');
      }

      toast.success('Submission image updated!');

      setUserData((prev) =>
        prev.map((s: any) => (s.id === submissionId ? { ...s, partImageUrl: imageUrl } : s))
      );
    } catch (err: any) {
      console.error('Error in handleImageUpload:', err);
      toast.error(err.message || 'Image upload failed');
    }
  };

  if (!isMounted || !authReady) {
    return (
      <div className="container mx-auto py-16 px-4 text-center text-sm text-gray-500">
        Checking admin session…
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      {!isLoggedIn ? (
        <div className="max-w-md mx-auto bg-white p-6 rounded-lg shadow-lg">
          <h3 className="text-2xl font-bold mb-4 text-center text-gray-800">Admin Login</h3>
          {error && <p className="text-red-500 mb-4 text-center">{error}</p>}
          <form onSubmit={handleLogin} className="flex flex-col space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="p-3 border border-gray-300 rounded-md"
              required
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="p-3 border border-gray-300 rounded-md"
              required
            />
            <button
              type="submit"
              className="bg-blue-600 text-white p-3 rounded-md hover:bg-blue-700 transition"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Auto-polling disabled to save Firebase reads
                {lastRefreshed ? ` • Last updated ${lastRefreshed}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchData({ startDate, endDate, limit: fetchLimit })}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Logout
              </button>
            </div>
          </div>

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <p className="text-xs font-medium text-gray-500">Showing Leads</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{filteredLeads.length}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">of {userData.length} loaded from Firebase</p>
            </div>
            <div className="bg-white rounded-xl border border-emerald-200 p-4 shadow-sm">
              <p className="text-xs font-medium text-emerald-700">Approved</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">{allApprovedLeads.length}</p>
              <p className="text-[11px] text-emerald-600/80 mt-0.5">all approved leads</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <p className="text-xs font-medium text-gray-500">Total Sales ($)</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                ${totalSalesValue.toLocaleString('en-US', { maximumFractionDigits: 2 })}
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">sum of saved Sale Values</p>
            </div>
            <div className="bg-white rounded-xl border border-blue-200 p-4 shadow-sm">
              <p className="text-xs font-medium text-blue-700">Google Ads (GCLID)</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{gclidLeads.length}</p>
              <p className="text-[11px] text-blue-600/80 mt-0.5">
                {approvedGclidLeads.length} Approved with GCLID
              </p>
            </div>
          </div>

          {/* Calendar Date Range Query Bar (Server-side Firestore query) */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700 mr-1">
                <Calendar className="h-3.5 w-3.5 text-gray-500" />
                Date Range:
              </span>
              <button
                type="button"
                onClick={() => applyPreset('today')}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-50 hover:bg-blue-50 hover:border-blue-300 text-gray-700 transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => applyPreset('7d')}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-50 hover:bg-blue-50 hover:border-blue-300 text-gray-700 transition-colors"
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => applyPreset('30d')}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-50 hover:bg-blue-50 hover:border-blue-300 text-gray-700 transition-colors"
              >
                Last 30 Days
              </button>
              <button
                type="button"
                onClick={() => applyPreset('latest50')}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 bg-gray-50 hover:bg-blue-50 hover:border-blue-300 text-gray-700 transition-colors"
              >
                Latest 50
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">From</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">To</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">Max Reads</label>
                <select
                  value={fetchLimit}
                  onChange={(e) => setFetchLimit(Number(e.target.value))}
                  className="px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={250}>250</option>
                  <option value={500}>500</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => fetchData({ startDate, endDate, limit: fetchLimit })}
                disabled={loading}
                className="px-4 py-1.5 text-xs font-bold rounded-lg bg-slate-800 hover:bg-slate-900 text-white transition-colors disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          </div>

          {/* Instant Client-Side Filters + Select/Delete/Export Toolbar */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, email, order ID, part, or GCLID..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors ${
                      statusFilter === st
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {st === 'all' ? 'All' : st}
                  </button>
                ))}
              </div>

              <select
                value={sourceFilter}
                onChange={(e) =>
                  setSourceFilter(e.target.value as 'all' | 'gclid' | 'chatbot' | 'reservation')
                }
                className="px-3 py-1.5 text-xs border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Sources</option>
                <option value="gclid">Google Ads (GCLID)</option>
                <option value="chatbot">Tony Chatbot</option>
                <option value="reservation">Online Reservation</option>
              </select>
            </div>

            <div className="border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllVisible}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 transition-colors"
                >
                  Select All Visible
                </button>
                {selectedIds.size > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedIds(new Set())}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 transition-colors"
                    >
                      Clear Selection ({selectedIds.size})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteIds(Array.from(selectedIds))}
                      disabled={deleting}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Selected ({selectedIds.size})
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleExportLeadsCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                {selectedIds.size > 0
                  ? `Export Selected CSV (${selectedIds.size})`
                  : `Export Leads CSV (${filteredLeads.length})`}
              </button>
            </div>
          </div>

          {/* Google Ads Offline Conversions Export Toolbar */}
          <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4 sm:p-5 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-blue-950">
                  Google Ads Offline Conversions Export
                </h3>
                <p className="text-xs text-blue-900/80">
                  <strong>{gclidLeads.length}</strong> lead(s) with GCLID •{' '}
                  <strong>{approvedGclidLeads.length}</strong> Approved with GCLID
                </p>
                <p className="text-[11px] text-blue-800/80">
                  Upload in Google Ads → Goals → Conversions → Uploads (use exact Conversion Name).
                </p>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-blue-950 mb-1">
                    Conversion Name
                  </label>
                  <input
                    type="text"
                    value={conversionName}
                    onChange={(e) => {
                      setConversionName(e.target.value);
                      localStorage.setItem(GADS_CONV_NAME_KEY, e.target.value);
                    }}
                    placeholder="Import Qualified Leads"
                    className="px-3 py-2 text-xs border border-blue-200 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-blue-950 mb-1">
                    Scope
                  </label>
                  <select
                    value={exportScope}
                    onChange={(e) => setExportScope(e.target.value as 'approved' | 'all')}
                    className="px-3 py-2 text-xs border border-blue-200 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="approved">Approved with GCLID</option>
                    <option value="all">All with GCLID</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleExportGoogleAdsCsv}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow transition-colors"
                >
                  Download Google Ads CSV
                </button>
                <button
                  type="button"
                  onClick={handleToggleAutoSync}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg border border-blue-300 bg-white hover:bg-blue-100 text-blue-900 shadow-sm transition-colors"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Auto-Sync Setup (HTTPS)
                </button>
              </div>
            </div>

            {showAutoSync && (
              <div className="mt-4 pt-4 border-t border-blue-200">
                <div className="bg-white border border-blue-200 rounded-lg p-4 space-y-3">
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-slate-900">
                      Automatic Daily Sync (Scheduled HTTPS Upload)
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      In Google Ads go to{' '}
                      <strong>
                        Goals → Conversions → Uploads → Schedules → + → Source: HTTPS → Frequency:
                        Every 24 hours
                      </strong>{' '}
                      and paste these values:
                    </p>
                  </div>

                  {autoSyncLoading ? (
                    <p className="text-xs text-slate-500">Loading credentials…</p>
                  ) : feedConfig && !feedConfig.configured ? (
                    <p className="text-xs text-red-600 font-medium">
                      GOOGLE_ADS_OFFLINE_FEED_SECRET is not configured on the server yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="w-28 shrink-0 font-semibold text-slate-700">
                          HTTPS URL
                        </span>
                        <code className="flex-1 px-2.5 py-1.5 rounded bg-slate-100 border border-slate-200 text-slate-900 break-all">
                          {scheduledFeedUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyToClipboard('HTTPS URL', scheduledFeedUrl)}
                          className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-900 text-white font-semibold shrink-0"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="w-28 shrink-0 font-semibold text-slate-700">Username</span>
                        <code className="flex-1 px-2.5 py-1.5 rounded bg-slate-100 border border-slate-200 text-slate-900">
                          {feedConfig?.username || 'googleads'}
                        </code>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard('Username', feedConfig?.username || 'googleads')
                          }
                          className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-900 text-white font-semibold shrink-0"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                        <span className="w-28 shrink-0 font-semibold text-slate-700">Password</span>
                        <code className="flex-1 px-2.5 py-1.5 rounded bg-slate-100 border border-slate-200 text-slate-900 break-all">
                          {showFeedPassword
                            ? feedConfig?.password || ''
                            : '••••••••••••••••••••••••••••••••'}
                        </code>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setShowFeedPassword((v) => !v)}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold"
                            aria-label={showFeedPassword ? 'Hide password' : 'Show password'}
                          >
                            {showFeedPassword ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyToClipboard('Password', feedConfig?.password || '')}
                            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-900 text-white font-semibold"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="loader ease-linear rounded-full border-8 border-t-8 border-gray-300 h-16 w-16 animate-spin"></div>
            </div>
          ) : (
            <>
              {filteredLeads.length > 0 ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredLeads.map((submission) => (
                    <li key={submission.id}>
                      <Card
                        variant="submission"
                        name={submission.name}
                        contact={submission.contact}
                        email={submission.email}
                        zipCode={submission.zipCode}
                        searchedPartFormatted={submission.searchedPartFormatted}
                        orderId={submission.orderId}
                        createdAt={formatDate(submission.createdAt)}
                        status={submission.status}
                        onStatusChange={(newStatus) => handleStatusChange(submission.id, newStatus)}
                        handleImageUpload={(e) => handleImageUpload(e, submission.id)}
                        id={submission.id}
                        className="hover:shadow-lg transition-shadow duration-200"
                        partImageUrl={submission.partImageUrl}
                        partImageUrls={submission.partImageUrls}
                        source={submission.source}
                        channel={submission.channel || submission.attribution?.channel}
                        gclid={submission.gclid || submission.attribution?.gclid}
                        utmCampaign={submission.utm_campaign || submission.attribution?.utm_campaign}
                        utmTerm={submission.utm_term || submission.attribution?.utm_term}
                        landingPage={submission.attribution?.landingPage}
                        saleValue={submission.saleValue}
                        onSaleValueSave={(val) => handleSaleValueSave(submission.id, val)}
                        selected={selectedIds.has(submission.id)}
                        onToggleSelect={() => toggleSelect(submission.id)}
                        onDelete={() => handleDeleteIds([submission.id])}
                        onPartInfoSave={(newVal) => handlePartInfoSave(submission.id, newVal)}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center text-gray-500 py-10">
                  No leads match your current filters or date range.
                </p>
              )}
            </>
          )}
        </div>
      )}
      <ToastContainer />
    </div>
  );
}
