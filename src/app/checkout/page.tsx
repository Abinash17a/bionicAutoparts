'use client';

import React, { useState, ChangeEvent, FormEvent, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { Lock, ShieldCheck, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Carousel } from '../components/Carousel';

interface FormData {
  orderId: string;
  amount: string;
  firstName: string;
  lastName: string;
  cardNumber: string;
  cvv: string;
  expiryDate: string;
  zipCode: string;
  securityCode?: string;
}

type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'unknown';
type OrderLookupState = 'idle' | 'loading' | 'found' | 'not_found';

function getCardType(cardNumber: string): CardBrand {
  const digits = cardNumber.replace(/\D/g, '');
  if (!digits) return 'unknown';
  if (digits[0] === '4') return 'visa';
  if (digits[0] === '5' || digits[0] === '2') return 'mastercard';
  if (digits[0] === '3') return 'amex';
  if (digits[0] === '6') return 'discover';
  return 'unknown';
}

function CardBrandBadges({ activeBrand }: { activeBrand: CardBrand }) {
  const badgeClass = (brand: CardBrand) =>
    `inline-flex items-center justify-center h-6 rounded border transition-all ${
      activeBrand === 'unknown' || activeBrand === brand
        ? 'opacity-100'
        : 'opacity-30 grayscale'
    } ${
      activeBrand === brand
        ? 'ring-2 ring-slate-900 border-slate-900'
        : 'border-slate-200'
    }`;

  return (
    <div className="flex items-center gap-1.5" aria-label="Accepted cards">
      <span className={`${badgeClass('visa')} px-1.5 bg-white`}>
        <svg className="w-7 h-3.5" viewBox="0 0 40 14" fill="none" aria-label="Visa">
          <text
            x="2"
            y="11.5"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontStyle="italic"
            fontSize="12"
            fill="#1A1F71"
          >
            VISA
          </text>
        </svg>
      </span>
      <span className={`${badgeClass('mastercard')} px-1.5 bg-white`}>
        <svg className="w-6 h-4" viewBox="0 0 28 18" fill="none" aria-label="Mastercard">
          <circle cx="11" cy="9" r="6.5" fill="#EB001B" />
          <circle cx="17" cy="9" r="6.5" fill="#F79E1B" fillOpacity="0.9" />
        </svg>
      </span>
      <span
        className={`inline-flex items-center justify-center h-6 px-1.5 rounded bg-[#006FCF] transition-all ${
          activeBrand === 'unknown' || activeBrand === 'amex'
            ? 'opacity-100'
            : 'opacity-30 grayscale'
        } ${activeBrand === 'amex' ? 'ring-2 ring-slate-900' : ''}`}
      >
        <svg className="w-7 h-3.5" viewBox="0 0 38 14" fill="none" aria-label="American Express">
          <text
            x="2"
            y="11"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="9.5"
            fill="#FFFFFF"
          >
            AMEX
          </text>
        </svg>
      </span>
      <span className={`${badgeClass('discover')} px-1.5 bg-white`}>
        <svg className="w-10 h-3.5" viewBox="0 0 54 14" fill="none" aria-label="Discover">
          <text
            x="1"
            y="10.5"
            fontFamily="Arial, sans-serif"
            fontWeight="700"
            fontSize="8.5"
            fill="#111827"
          >
            DISCOVER
          </text>
          <circle cx="49" cy="7" r="3" fill="#F97316" />
        </svg>
      </span>
    </div>
  );
}

export default function PaymentPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    orderId: '',
    amount: '',
    firstName: '',
    lastName: '',
    cardNumber: '',
    cvv: '',
    expiryDate: '',
    zipCode: '',
    securityCode: '',
  });
  const [isSubmit, setIsSubmit] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [orderData, setOrderData] = useState<any[]>([]);
  const [orderLookupState, setOrderLookupState] = useState<OrderLookupState>('idle');

  const router = useRouter();

  const lookupOrder = useCallback(async (rawId: string) => {
    const cleanId = rawId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
    if (cleanId.length !== 6) {
      setOrderData([]);
      setOrderLookupState('idle');
      return;
    }

    setOrderLookupState('loading');
    try {
      const ts = Date.now();
      const [responseSubmissions, responseSubmissionsV2] = await Promise.all([
        fetch(`/api/getSubmissions?orderId=${encodeURIComponent(cleanId)}&timestamp=${ts}`),
        fetch(`/api/getSubmissionsv2?orderId=${encodeURIComponent(cleanId)}&timestamp=${ts}`),
      ]);

      const [dataSubmissions, dataSubmissionsV2] = await Promise.all([
        responseSubmissions.json().catch(() => ({})),
        responseSubmissionsV2.json().catch(() => ({})),
      ]);

      let combinedData: any[] = [];
      if (responseSubmissions.ok && Array.isArray(dataSubmissions.submissions)) {
        combinedData = [...combinedData, ...dataSubmissions.submissions];
      }
      if (responseSubmissionsV2.ok && Array.isArray(dataSubmissionsV2.submissions)) {
        combinedData = [...combinedData, ...dataSubmissionsV2.submissions];
      }

      if (combinedData.length > 0) {
        combinedData.sort((a: any, b: any) => {
          const dateA = a.createdAt?.seconds ? Number(a.createdAt.seconds) * 1000 : 0;
          const dateB = b.createdAt?.seconds ? Number(b.createdAt.seconds) * 1000 : 0;
          return dateB - dateA;
        });

        const groupedData = combinedData.reduce((acc: any[], item: any) => {
          const existingEntry = acc.find((entry: any) => entry.orderId === item.orderId);
          if (existingEntry) {
            const existingParts = existingEntry.searchedPartFormatted || '';
            const newPart = item.searchedPartFormatted || '';
            if (newPart && !existingParts.includes(newPart)) {
              existingEntry.searchedPartFormatted =
                existingParts + (existingParts ? ' | ' : '') + newPart;
            }

            const existingUrls: string[] = Array.isArray(existingEntry.partImageUrls)
              ? [...existingEntry.partImageUrls]
              : [];
            if (Array.isArray(item.partImageUrls)) {
              for (const u of item.partImageUrls) {
                if (typeof u === 'string' && u.trim() && !existingUrls.includes(u.trim())) {
                  existingUrls.push(u.trim());
                }
              }
            }
            if (
              typeof item.partImageUrl === 'string' &&
              item.partImageUrl.trim() &&
              !existingUrls.includes(item.partImageUrl.trim())
            ) {
              existingUrls.push(item.partImageUrl.trim());
            }
            existingEntry.partImageUrls = existingUrls;

            const existingDate = existingEntry.createdAt?.seconds
              ? Number(existingEntry.createdAt.seconds) * 1000
              : 0;
            const newDate = item.createdAt?.seconds
              ? Number(item.createdAt.seconds) * 1000
              : 0;
            if (newDate > existingDate) {
              existingEntry.createdAt = item.createdAt;
            }
          } else {
            acc.push({ ...item });
          }
          return acc;
        }, []);

        setOrderData(groupedData);
        setOrderLookupState('found');
      } else {
        setOrderData([]);
        setOrderLookupState('not_found');
      }
    } catch (error) {
      console.error('Error fetching order data:', error);
      setOrderData([]);
      setOrderLookupState('not_found');
    }
  }, []);

  useEffect(() => {
    setIsMounted(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const urlOrderId = (params.get('orderId') || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
      if (urlOrderId.length === 6) {
        setFormData((prev) => ({ ...prev, orderId: urlOrderId }));
        lookupOrder(urlOrderId);
      }
    } catch {
      // Ignore malformed URL query strings
    }
  }, [lookupOrder]);

  const uploadedPhotos = useMemo(() => {
    if (!orderData || orderData.length === 0) return [];
    const first = orderData[0];
    const list: string[] = [];
    if (Array.isArray(first.partImageUrls)) {
      for (const u of first.partImageUrls) {
        if (typeof u === 'string' && u.trim()) list.push(u.trim());
      }
    }
    if (typeof first.partImageUrl === 'string' && first.partImageUrl.trim()) {
      list.push(first.partImageUrl.trim());
    }
    return Array.from(new Set(list));
  }, [orderData]);

  const activeBrand = useMemo(() => getCardType(formData.cardNumber), [formData.cardNumber]);

  const formattedAmount = useMemo(() => {
    const parsed = parseFloat(formData.amount);
    if (!Number.isFinite(parsed) || parsed <= 0) return '';
    return parsed.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }, [formData.amount]);

  if (!isMounted) return null;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === 'expiryDate') {
      const digits = value.replace(/\D/g, '').slice(0, 4);
      const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}` : digits;
      setFormData((prev) => ({ ...prev, expiryDate: formatted }));
      return;
    }

    if (name === 'cardNumber') {
      const digits = value.replace(/\D/g, '').slice(0, 16);
      const formatted = digits.replace(/(.{4})(?=.)/g, '$1 ');
      setFormData((prev) => ({ ...prev, cardNumber: formatted }));
      return;
    }

    if (name === 'amount') {
      const cleaned = value.replace(/[^0-9.]/g, '');
      const parts = cleaned.split('.');
      const normalized =
        parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
      setFormData((prev) => ({ ...prev, amount: normalized }));
      return;
    }

    if (name === 'cvv') {
      const maxLen = activeBrand === 'amex' ? 4 : 3;
      const digits = value.replace(/\D/g, '').slice(0, maxLen);
      setFormData((prev) => ({ ...prev, cvv: digits }));
      return;
    }

    if (name === 'securityCode') {
      const digits = value.replace(/\D/g, '').slice(0, 3);
      setFormData((prev) => ({ ...prev, securityCode: digits }));
      return;
    }

    if (name === 'orderId') {
      const formatted = value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6);
      setFormData((prev) => ({ ...prev, orderId: formatted }));
      if (formatted.length === 6) {
        lookupOrder(formatted);
      } else {
        setOrderData([]);
        setOrderLookupState('idle');
      }
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validationErrors: string[] = [];

    if (!formData.orderId || formData.orderId.trim() === '') {
      validationErrors.push('Order ID is required.');
    } else if (formData.orderId.length !== 6) {
      validationErrors.push('Order ID must be exactly 6 characters.');
    } else if (!/^[A-Za-z0-9]+$/.test(formData.orderId)) {
      validationErrors.push('Order ID must be alphanumeric.');
    } else if (orderData.length === 0) {
      validationErrors.push('Order ID not found. Please enter a valid Order ID.');
    }

    const parsedAmount = parseFloat(formData.amount);
    if (!formData.amount || formData.amount.trim() === '') {
      validationErrors.push('Amount is required.');
    } else if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      validationErrors.push('Amount must be a valid positive number.');
    }

    if (!formData.firstName || formData.firstName.trim() === '') {
      validationErrors.push('First name is required.');
    } else if (/[^A-Za-z ]/.test(formData.firstName)) {
      validationErrors.push('First name must only contain letters and spaces.');
    }

    if (!formData.lastName || formData.lastName.trim() === '') {
      validationErrors.push('Last name is required.');
    } else if (!/^[A-Za-z]+( [A-Za-z]+)?$/.test(formData.lastName)) {
      validationErrors.push('Last name must only contain letters with a single space allowed.');
    }

    const cardDigits = formData.cardNumber.replace(/\s/g, '');
    if (!cardDigits) {
      validationErrors.push('Card number is required.');
    } else if (cardDigits.length < 13) {
      validationErrors.push('Card number must be at least 13 digits.');
    }

    if (!formData.expiryDate || formData.expiryDate.trim() === '') {
      validationErrors.push('Expiry date is required.');
    } else {
      const [month, year] = formData.expiryDate.split('/');
      if (!month || !year || month.length !== 2 || year.length !== 2) {
        validationErrors.push('Invalid expiry date format. Please use MM/YY.');
      } else {
        const expiryMonth = parseInt(month, 10);
        const expiryYear = parseInt(year, 10);
        const now = new Date();
        const currentYear = now.getFullYear() % 100;
        const currentMonth = now.getMonth() + 1;

        if (expiryMonth < 1 || expiryMonth > 12) {
          validationErrors.push('Invalid expiry month. Month must be between 01 and 12.');
        } else if (
          expiryYear < currentYear ||
          (expiryYear === currentYear && expiryMonth < currentMonth)
        ) {
          validationErrors.push('Expiry date cannot be in the past.');
        }
      }
    }

    if (activeBrand === 'amex') {
      if (!formData.cvv || !/^\d{3,4}$/.test(formData.cvv)) {
        validationErrors.push('Please enter a valid CVV for American Express.');
      }
      if (!formData.securityCode || !/^\d{3}$/.test(formData.securityCode)) {
        validationErrors.push('Please enter a valid 3-digit security code for American Express.');
      }
    } else if (!formData.cvv || !/^\d{3}$/.test(formData.cvv)) {
      validationErrors.push('Please enter a valid 3-digit CVV.');
    }

    if (!formData.zipCode || !/^[A-Za-z0-9\s-]{3,10}$/.test(formData.zipCode.trim())) {
      validationErrors.push('Please enter a valid billing ZIP / postal code.');
    }

    if (validationErrors.length > 0) {
      toast.error(validationErrors[0], { position: 'top-center', autoClose: 3500 });
      return;
    }

    try {
      setIsSubmit(true);
      await addDoc(collection(db, 'payments'), {
        ...formData,
        createdAt: serverTimestamp(),
      });
      toast.success('Payment will be processed soon!', {
        position: 'top-center',
        autoClose: 3000,
      });

      setFormData({
        orderId: '',
        amount: '',
        firstName: '',
        lastName: '',
        cardNumber: '',
        cvv: '',
        expiryDate: '',
        zipCode: '',
        securityCode: '',
      });
      setOrderData([]);
      setOrderLookupState('idle');
      setShowModal(true);
    } catch (error) {
      console.error('Error adding document: ', error);
      toast.error('Failed to save payment details.', {
        position: 'top-center',
        autoClose: 3000,
      });
    } finally {
      setIsSubmit(false);
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
    router.push('/');
  };

  const activeOrder = orderData.length > 0 ? orderData[0] : null;
  const formattedOrderDate = activeOrder?.createdAt?.seconds
    ? new Date(Number(activeOrder.createdAt.seconds) * 1000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <div className="py-2 sm:py-6 max-w-5xl mx-auto">
      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <form onSubmit={handleSubmit} autoComplete="on">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column — Order Verification, Photos & Summary */}
            <div className="lg:col-span-7 bg-slate-50 border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-8 space-y-6">
              {/* Brand Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Image
                    src="/logo1.png"
                    alt="USA Used Auto Parts"
                    width={36}
                    height={36}
                    className="rounded-lg object-contain bg-white border border-slate-200 p-0.5"
                  />
                  <div>
                    <div className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                      USA Used Auto Parts
                    </div>
                    <div className="text-xs text-slate-500">usausedautopart.com</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Secure
                </span>
              </div>

              {/* Order ID & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="orderId"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Order ID <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="orderId"
                      type="text"
                      name="orderId"
                      value={formData.orderId}
                      onChange={handleChange}
                      maxLength={6}
                      placeholder="6-char Order ID"
                      autoComplete="off"
                      className={`w-full px-3.5 py-2.5 pr-24 text-sm font-mono font-semibold bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 ${
                        orderLookupState === 'found'
                          ? 'border-emerald-400'
                          : orderLookupState === 'not_found'
                          ? 'border-amber-400'
                          : 'border-slate-300'
                      }`}
                    />
                    {orderLookupState === 'loading' && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Checking
                      </span>
                    )}
                    {orderLookupState === 'found' && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Found
                      </span>
                    )}
                    {orderLookupState === 'not_found' && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Not found
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="amount"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Amount (USD) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-semibold">
                      $
                    </span>
                    <input
                      id="amount"
                      type="text"
                      name="amount"
                      value={formData.amount}
                      onChange={handleChange}
                      placeholder="0.00"
                      inputMode="decimal"
                      autoComplete="off"
                      className="w-full pl-7 pr-3.5 py-2.5 text-sm font-mono font-semibold bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* Order Details Area */}
              {activeOrder ? (
                <div className="space-y-4">
                  {/* Show photos ONLY when images are uploaded for this order */}
                  {uploadedPhotos.length > 0 && (
                    <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm">
                      <Carousel imageUrls={uploadedPhotos} />
                    </div>
                  )}

                  {/* Full Part Description & Order Metadata */}
                  <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                        Part Description
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                        <CheckCircle2 className="w-3 h-3" />
                        Verified
                      </span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed break-words">
                      {activeOrder.searchedPartFormatted || 'Auto parts order'}
                    </div>

                    {(activeOrder.name ||
                      formattedOrderDate ||
                      activeOrder.contact ||
                      activeOrder.email) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 pt-2 border-t border-slate-100 text-xs">
                        {activeOrder.name && (
                          <div>
                            <span className="block text-slate-500">Customer</span>
                            <span className="font-semibold text-slate-900">{activeOrder.name}</span>
                          </div>
                        )}
                        {formattedOrderDate && (
                          <div>
                            <span className="block text-slate-500">Order Date</span>
                            <span className="font-semibold text-slate-900">
                              {formattedOrderDate}
                            </span>
                          </div>
                        )}
                        {activeOrder.contact && (
                          <div>
                            <span className="block text-slate-500">Phone</span>
                            <span className="font-semibold text-slate-900">
                              {activeOrder.contact}
                            </span>
                          </div>
                        )}
                        {activeOrder.email && (
                          <div className="min-w-0">
                            <span className="block text-slate-500">Email</span>
                            <span className="font-semibold text-slate-900 break-all">
                              {activeOrder.email}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Summary Totals */}
                  <div className="space-y-2.5 border-t border-slate-200 pt-4 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Order ID</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {formData.orderId}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>6-Month Core Replacement Warranty</span>
                      <span className="font-semibold text-emerald-700">Included</span>
                    </div>
                    <div className="flex justify-between items-baseline border-t border-slate-200 pt-3 mt-2">
                      <span className="font-bold text-slate-900 text-sm">Total Due (USD)</span>
                      <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                        {formattedAmount ? `$${formattedAmount}` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className={`rounded-xl border border-dashed p-5 text-center space-y-2 ${
                    orderLookupState === 'not_found'
                      ? 'border-amber-300 bg-amber-50/70'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto ${
                      orderLookupState === 'not_found'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {orderLookupState === 'loading' ? (
                      <Loader2 className="w-5 h-5 animate-spin text-slate-600" />
                    ) : orderLookupState === 'not_found' ? (
                      <AlertCircle className="w-5 h-5" />
                    ) : (
                      <Lock className="w-5 h-5" />
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    {orderLookupState === 'loading'
                      ? 'Looking up your order…'
                      : orderLookupState === 'not_found'
                      ? 'Order not found'
                      : 'Enter your 6-character Order ID'}
                  </p>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">
                    {orderLookupState === 'not_found'
                      ? 'No order found for that ID. Please double-check your 6-character Order ID.'
                      : 'Your part description and order details will appear here automatically.'}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column — Card Payment Form */}
            <div className="lg:col-span-5 bg-white p-5 sm:p-8 flex flex-col justify-center">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <h1 className="text-base font-bold text-slate-900">Card Payment Details</h1>
                  <CardBrandBadges activeBrand={activeBrand} />
                </div>

                {/* First & Last Name */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="firstName"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="John"
                      autoComplete="given-name"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lastName"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Last Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Doe"
                      autoComplete="family-name"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>
                </div>

                {/* Card Number */}
                <div>
                  <label
                    htmlFor="cardNumber"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Card Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="cardNumber"
                      type="text"
                      name="cardNumber"
                      value={formData.cardNumber}
                      onChange={handleChange}
                      maxLength={19}
                      inputMode="numeric"
                      placeholder="1234 5678 9012 3456"
                      autoComplete="cc-number"
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 tracking-wider font-mono focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Expiry, CVV, Billing ZIP */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="expiryDate"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Expiry <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="expiryDate"
                      type="text"
                      name="expiryDate"
                      value={formData.expiryDate}
                      onChange={handleChange}
                      maxLength={5}
                      inputMode="numeric"
                      placeholder="MM/YY"
                      autoComplete="cc-exp"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cvv"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      CVV <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="cvv"
                      type="text"
                      name="cvv"
                      value={formData.cvv}
                      onChange={handleChange}
                      maxLength={activeBrand === 'amex' ? 4 : 3}
                      inputMode="numeric"
                      placeholder={activeBrand === 'amex' ? '1234' : '123'}
                      autoComplete="cc-csc"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label
                      htmlFor="zipCode"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Billing ZIP <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="zipCode"
                      type="text"
                      name="zipCode"
                      value={formData.zipCode}
                      onChange={handleChange}
                      placeholder="12345"
                      autoComplete="postal-code"
                      className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 font-mono focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>
                </div>

                {/* Amex Security Code */}
                {activeBrand === 'amex' && (
                  <div>
                    <label
                      htmlFor="securityCode"
                      className="block text-xs font-semibold text-amber-900 mb-1"
                    >
                      Security Code (3 digits on back) <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="securityCode"
                      type="text"
                      name="securityCode"
                      value={formData.securityCode || ''}
                      onChange={handleChange}
                      maxLength={3}
                      inputMode="numeric"
                      placeholder="123"
                      autoComplete="cc-csc"
                      className="w-full px-3.5 py-2.5 text-sm bg-amber-50 border border-amber-300 rounded-lg text-slate-900 placeholder:text-amber-500 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmit}
                  className={`w-full mt-2 py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors ${
                    isSubmit
                      ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isSubmit ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>{formattedAmount ? `Pay $${formattedAmount} USD` : 'Pay Now'}</span>
                    </>
                  )}
                </button>

                <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Credit &amp; Debit Cards &bull; 30-Day RA Returns</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* Success Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 sm:p-8 rounded-2xl text-center shadow-2xl max-w-md w-full border border-slate-200">
            <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
              Payment Submitted Successfully!
            </h2>
            <p className="text-slate-600 mb-6 text-sm">
              Your order will be processed through Flippart-Kart (
              <span className="text-slate-900 font-semibold">Zepto LLC</span>) shortly.
            </p>
            <button
              type="button"
              onClick={handleModalClose}
              className="w-full sm:w-auto bg-slate-900 text-white py-3 px-8 rounded-xl hover:bg-slate-800 transition-colors font-semibold text-sm"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}

      <ToastContainer />
    </div>
  );
}
