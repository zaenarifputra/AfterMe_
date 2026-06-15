import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Building2, Check, Image as ImageIcon, Loader2, Mail, Phone, PlusCircle, Store, Upload, CreditCard, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/useI18n';
import { getBusinessPlans } from '../../lib/businessPlans';
import { cn } from '../../lib/utils';
import { supabase } from '../../lib/supabase';
import type { Business } from '../../types';

type OnboardingPlanId = 'starter' | 'growth' | 'pro';
type BillingCycle = 'monthly' | 'yearly';
type CmsComponentConfig = {
  id: string;
  label: string;
  enabled: boolean;
  title: string;
  body: string;
};

function getDefaultCmsComponents(locale: 'en' | 'id'): CmsComponentConfig[] {
  const isId = locale === 'id';
  return [
    {
      id: 'owner-summary',
      label: isId ? 'Kartu Ringkasan Owner' : 'Owner Summary Card',
      enabled: true,
      title: isId ? 'Operasional hari ini' : 'Today operations',
      body: isId ? 'Pantau antrean, booking, dan performa toko dalam satu tampilan.' : 'Monitor queues, bookings, and store performance in one view.',
    },
    {
      id: 'customer-banner',
      label: isId ? 'Banner Info Pelanggan' : 'Customer Info Banner',
      enabled: true,
      title: isId ? 'Datang sesuai giliran' : 'Arrive on your turn',
      body: isId ? 'Pelanggan akan menerima estimasi waktu dan pesan otomatis dari toko.' : 'Customers receive wait estimates and automated store messages.',
    },
    {
      id: 'support-note',
      label: isId ? 'Catatan Bantuan Toko' : 'Store Support Note',
      enabled: false,
      title: isId ? 'Butuh bantuan?' : 'Need support?',
      body: isId ? 'Hubungi tim toko melalui chat jika ada perubahan layanan atau jadwal.' : 'Contact the store team through chat for service or schedule changes.',
    },
  ];
}

function loadMidtransSnap(clientKey: string, isProduction: boolean) {
  return new Promise<void>((resolve, reject) => {
    const scriptId = 'midtrans-snap-js';
    const src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (existing && existing.src === src && existing.getAttribute('data-client-key') === clientKey) {
      if ((window as any).snap) resolve();
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Midtrans Snap gagal dimuat.')), { once: true });
      return;
    }

    existing?.remove();
    const script = document.createElement('script');
    script.id = scriptId;
    script.src = src;
    script.async = true;
    script.setAttribute('data-client-key', clientKey);
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Midtrans Snap gagal dimuat.'));
    document.body.appendChild(script);
  });
}

const businessImagePresets = [
  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1200&q=80',
  'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1200&q=80',
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1200&q=80',
  'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=1200&q=80',
  'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=1200&q=80',
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80',
];

const monthlyPlanAmounts: Record<OnboardingPlanId, number> = {
  starter: 0,
  growth: 99000,
  pro: 249000,
};

function slugifySubdomain(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function OwnerOnboarding({ biz }: { biz?: Business }) {
  const { user, refreshData } = useApp();
  const { locale } = useI18n();
  const ownerDraft = useMemo(() => {
    try {
      const raw = localStorage.getItem('afterme_owner_onboarding_draft');
      return raw ? JSON.parse(raw) as Partial<{
        name: string;
        category: string;
        address: string;
        description: string;
      }> : {};
    } catch {
      return {};
    }
  }, []);
  const selectedPlanDraft = useMemo(() => {
    try {
      const raw = localStorage.getItem('afterme_selected_plan');
      return raw === 'starter' || raw === 'growth' || raw === 'pro' ? raw : null;
    } catch {
      return null;
    }
  }, []);

  const [selectedPlan, setSelectedPlan] = useState<OnboardingPlanId>(biz?.notificationSettings?.selectedPlan as OnboardingPlanId ?? selectedPlanDraft ?? 'growth');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(biz?.notificationSettings?.billingCycle as BillingCycle ?? 'yearly');
  const [newBizName, setNewBizName] = useState(biz?.name ?? ownerDraft.name ?? '');
  const [subdomain, setSubdomain] = useState(biz?.slug ?? (ownerDraft.name ? slugifySubdomain(ownerDraft.name) : ''));
  const [subdomainTouched, setSubdomainTouched] = useState(Boolean(biz?.slug || ownerDraft.name));
  const [newBizDesc, setNewBizDesc] = useState(biz?.description ?? ownerDraft.description ?? '');
  const [newBizCategory, setNewBizCategory] = useState(biz?.category ?? ownerDraft.category ?? 'Services');
  const [newBizHours, setNewBizHours] = useState(biz?.openingHours ?? '09:00 - 18:00');
  const [newBizAddress, setNewBizAddress] = useState(biz?.address ?? ownerDraft.address ?? '');
  const [ownerName, setOwnerName] = useState(biz?.notificationSettings?.ownerName ?? user?.name ?? '');
  const [ownerWhatsapp, setOwnerWhatsapp] = useState(biz?.notificationSettings?.ownerWhatsapp ?? '');
  const [selectedImage, setSelectedImage] = useState(biz?.imageUrl ?? businessImagePresets[0]);
  const [imageError, setImageError] = useState('');
  const [isOnboardingSubmitting, setIsOnboardingSubmitting] = useState(false);
  const [onboardingStatus, setOnboardingStatus] = useState('');
  const [onboardingError, setOnboardingError] = useState('');
  const [editMode, setEditMode] = useState(false);

  const businessPlans = useMemo(() => getBusinessPlans(locale), [locale]);
  const activePlan = businessPlans.find(plan => plan.id === selectedPlan) ?? businessPlans[0]!;
  const monthlyAmount = monthlyPlanAmounts[selectedPlan];
  const payableAmount = selectedPlan === 'starter'
    ? 0
    : billingCycle === 'yearly'
      ? monthlyAmount * 10
      : monthlyAmount;
  const billingLabel = billingCycle === 'yearly'
    ? (locale === 'id' ? '1 Tahun' : '1 Year')
    : (locale === 'id' ? 'Bulanan' : 'Monthly');

  const handleNameChange = (value: string) => {
    setNewBizName(value);
    if (!subdomainTouched) setSubdomain(slugifySubdomain(value));
  };

  const handleImageUpload = (file?: File) => {
    setImageError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setImageError(locale === 'id' ? 'File harus berupa gambar.' : 'File must be an image.');
      return;
    }
    if (file.size > 1_000_000) {
      setImageError(locale === 'id' ? 'Ukuran gambar maksimal 1 MB.' : 'Maximum image size is 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSelectedImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubdomain = slugifySubdomain(subdomain || newBizName);
    if (!user) return;

    // Validate required fields
    if (!newBizName.trim() || !cleanSubdomain || !newBizDesc.trim() || !newBizCategory || !newBizHours.trim() || !newBizAddress.trim() || !ownerName.trim() || !ownerWhatsapp.trim()) {
      setOnboardingError(locale === 'id' ? 'Semua kolom form wajib diisi.' : 'All form fields are required.');
      setEditMode(true);
      return;
    }

    // Validate WhatsApp digits count (9 to 15 digits)
    const cleanWhatsapp = ownerWhatsapp.trim().replace(/[^0-9]/g, '');
    if (!/^[0-9]{9,15}$/.test(cleanWhatsapp)) {
      setOnboardingError(locale === 'id' 
        ? 'Nomor WhatsApp tidak valid. Masukkan angka saja sepanjang 9-15 digit (contoh: 081234567890).' 
        : 'Invalid WhatsApp number. Enter digits only between 9-15 digits (example: 081234567890).');
      setEditMode(true);
      return;
    }

    setIsOnboardingSubmitting(true);
    setOnboardingStatus(locale === 'id' ? 'Mendaftarkan profil bisnis...' : 'Registering business profile...');
    setOnboardingError('');
    setEditMode(false);

    const businessId = biz?.id || `b_${newBizName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString().slice(-4)}`;
    const shouldCheckout = selectedPlan !== 'starter';

    if (shouldCheckout) {
      sessionStorage.setItem('afterme_onboarding_payment_active', 'true');
      window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: true } }));
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/businesses', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          id: businessId,
          slug: cleanSubdomain,
          name: newBizName.trim(),
          description: newBizDesc.trim(),
          category: newBizCategory,
          openingHours: newBizHours.trim(),
          address: newBizAddress.trim(),
          ownerId: user.id,
          imageUrl: selectedImage,
          images: businessImagePresets.filter(image => image !== selectedImage).slice(0, 3),
          videoUrl: '',
          isOpen: true,
          visitNotes: '',
          notificationSettings: {
            enabled: true,
            minutesBefore: 60,
            messageTemplate: 'Reminder: Your appointment at {business} is at {time}.',
            planId: 'starter',
            ownerName: ownerName.trim(),
            ownerWhatsapp: ownerWhatsapp.trim(),
            selectedPlan,
            billingCycle,
            cmsConfig: {
              components: getDefaultCmsComponents(locale),
            },
          },
          ownerName: user.name,
          ownerEmail: user.email,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const message = [err.error, err.hint].filter(Boolean).join(' ');
        throw new Error(message || `Gagal mendaftarkan bisnis (Status: ${res.status})`);
      }

      localStorage.removeItem('afterme_owner_onboarding_draft');

      if (shouldCheckout) {
        setOnboardingStatus(locale === 'id' ? 'Menyiapkan pembayaran Midtrans...' : 'Preparing Midtrans payment...');
        localStorage.setItem('afterme_pending_billing_cycle', billingCycle);

        try {
          const checkoutRes = await fetch('/api/subscriptions/checkout', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              businessId,
              planId: selectedPlan,
              billingCycle,
            }),
          });

          const checkoutData = await checkoutRes.json().catch(() => ({}));
          if (!checkoutRes.ok) {
            throw new Error(checkoutData.error || 'Gagal membuat invoice pembayaran.');
          }

          await loadMidtransSnap(checkoutData.clientKey, Boolean(checkoutData.isProduction));

          if (!(window as any).snap) {
            sessionStorage.removeItem('afterme_onboarding_payment_active');
            window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
            window.location.href = checkoutData.redirectUrl;
            return;
          }

          (window as any).snap.pay(checkoutData.token, {
            onSuccess: async () => {
              sessionStorage.removeItem('afterme_onboarding_payment_active');
              window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
              localStorage.removeItem('afterme_pending_plan_checkout');
              localStorage.removeItem('afterme_pending_billing_cycle');
              await refreshData();
            },
            onPending: async () => {
              sessionStorage.removeItem('afterme_onboarding_payment_active');
              window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
              await refreshData();
            },
            onError: async () => {
              sessionStorage.removeItem('afterme_onboarding_payment_active');
              window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
              setOnboardingError(locale === 'id' ? 'Pembayaran gagal. Silakan coba lagi.' : 'Payment failed. Please try again.');
              setIsOnboardingSubmitting(false);
              await refreshData();
            },
            onClose: async () => {
              sessionStorage.removeItem('afterme_onboarding_payment_active');
              window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
              setOnboardingError(locale === 'id' ? 'Pembayaran gagal atau dibatalkan. Silakan lakukan pembayaran untuk mengakses dasbor.' : 'Payment failed or canceled. Please make the payment to access your dashboard.');
              setIsOnboardingSubmitting(false);
              await refreshData();
            },
          });
        } catch (checkoutErr: any) {
          sessionStorage.removeItem('afterme_onboarding_payment_active');
          window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
          await refreshData();
        }
      } else {
        await refreshData();
      }
    } catch (err: any) {
      sessionStorage.removeItem('afterme_onboarding_payment_active');
      window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
      setOnboardingError(err.message || 'Gagal membuat profil bisnis.');
      setIsOnboardingSubmitting(false);
      setEditMode(true);
    }
  };

  const handlePayPending = async (businessId: string, planId: OnboardingPlanId, cycle: BillingCycle) => {
    setIsOnboardingSubmitting(true);
    setOnboardingStatus(locale === 'id' ? 'Menyiapkan pembayaran Midtrans...' : 'Preparing Midtrans payment...');
    setOnboardingError('');

    sessionStorage.setItem('afterme_onboarding_payment_active', 'true');
    window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: true } }));

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const checkoutRes = await fetch('/api/subscriptions/checkout', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          businessId,
          planId,
          billingCycle: cycle,
        }),
      });

      const checkoutData = await checkoutRes.json().catch(() => ({}));
      if (!checkoutRes.ok) {
        throw new Error(checkoutData.error || 'Gagal membuat invoice pembayaran.');
      }

      await loadMidtransSnap(checkoutData.clientKey, Boolean(checkoutData.isProduction));

      if (!(window as any).snap) {
        sessionStorage.removeItem('afterme_onboarding_payment_active');
        window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
        window.location.href = checkoutData.redirectUrl;
        return;
      }

      (window as any).snap.pay(checkoutData.token, {
        onSuccess: async () => {
          sessionStorage.removeItem('afterme_onboarding_payment_active');
          window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
          localStorage.removeItem('afterme_pending_plan_checkout');
          localStorage.removeItem('afterme_pending_billing_cycle');
          await refreshData();
        },
        onPending: async () => {
          sessionStorage.removeItem('afterme_onboarding_payment_active');
          window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
          await refreshData();
        },
        onError: async () => {
          sessionStorage.removeItem('afterme_onboarding_payment_active');
          window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
          setOnboardingError(locale === 'id' ? 'Pembayaran gagal. Silakan coba lagi.' : 'Payment failed. Please try again.');
          setIsOnboardingSubmitting(false);
          await refreshData();
        },
        onClose: async () => {
          sessionStorage.removeItem('afterme_onboarding_payment_active');
          window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
          setOnboardingError(locale === 'id' ? 'Pembayaran gagal atau dibatalkan. Silakan lakukan pembayaran untuk mengakses dasbor.' : 'Payment failed or canceled. Please make the payment to access your dashboard.');
          setIsOnboardingSubmitting(false);
          await refreshData();
        },
      });
    } catch (checkoutErr: any) {
      sessionStorage.removeItem('afterme_onboarding_payment_active');
      window.dispatchEvent(new CustomEvent('afterme:onboarding-payment-active', { detail: { active: false } }));
      setOnboardingError(checkoutErr.message || 'Gagal memulai pembayaran.');
      setIsOnboardingSubmitting(false);
    }
  };

  const handleDowngradePlan = async (business: Business) => {
    if (!window.confirm(locale === 'id' ? 'Apakah Anda yakin ingin membatalkan paket berbayar dan beralih ke Paket Gratis (Starter)?' : 'Are you sure you want to cancel the paid plan and switch to the Free (Starter) Plan?')) {
      return;
    }

    setIsOnboardingSubmitting(true);
    setOnboardingStatus(locale === 'id' ? 'Mengubah paket ke Gratis...' : 'Changing plan to Free...');
    setOnboardingError('');

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(`/api/businesses/${business.id}/settings`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          selectedPlan: 'starter',
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal mengubah paket.');
      }

      localStorage.removeItem('afterme_pending_plan_checkout');
      localStorage.removeItem('afterme_pending_billing_cycle');
      await refreshData();
    } catch (err: any) {
      setOnboardingError(err.message || 'Gagal mengubah paket.');
    } finally {
      setIsOnboardingSubmitting(false);
    }
  };

  const isPendingPayment = biz && 
    (biz.notificationSettings?.selectedPlan === 'growth' || biz.notificationSettings?.selectedPlan === 'pro') &&
    biz.notificationSettings?.planId === 'starter';

  if (isPendingPayment && biz && !editMode) {
    const pendingPlanId = biz.notificationSettings?.selectedPlan as OnboardingPlanId;
    const cycle = biz.notificationSettings?.billingCycle as BillingCycle || 'monthly';
    const plan = businessPlans.find(p => p.id === pendingPlanId) ?? businessPlans[1]!;
    const amount = monthlyPlanAmounts[pendingPlanId] * (cycle === 'yearly' ? 10 : 1);

    return (
      <div className="w-full max-w-2xl mx-auto py-12 px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-[#1E1F20] border border-gray-200 dark:border-[#444746] rounded-[28px] p-6 sm:p-8 shadow-xl relative overflow-hidden text-center"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center mx-auto mb-6 text-amber-500 animate-pulse">
            <CreditCard size={32} />
          </div>

          <h2 className="text-[28px] font-black tracking-tight leading-tight mb-2 text-[#1D1D1F] dark:text-[#E3E3E3]">
            {locale === 'id' ? 'Selesaikan Pembayaran Anda' : 'Complete Your Payment'}
          </h2>
          <p className="text-gray-500 dark:text-[#C4C7C5] font-medium text-sm max-w-md mx-auto leading-relaxed mb-6">
            {locale === 'id'
              ? `Toko "${biz.name}" telah terdaftar. Silakan lakukan pembayaran untuk mengaktifkan paket ${plan.name}.`
              : `Store "${biz.name}" has been registered. Please complete the payment to activate the ${plan.name} plan.`}
          </p>

          {onboardingError && (
            <div className="p-4 mb-5 rounded-[14px] bg-[#FF3B30]/10 border border-[#FF3B30]/25 text-[#FF6B63] text-sm font-semibold">
              {onboardingError}
            </div>
          )}

          <div className="p-6 rounded-[20px] bg-slate-50 dark:bg-[#131314] border border-gray-100 dark:border-[#303134] text-left mb-6 space-y-4">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-[#303134] pb-3">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  {locale === 'id' ? 'Paket Terpilih' : 'Selected Plan'}
                </p>
                <p className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                  {plan.name} ({cycle === 'yearly' ? (locale === 'id' ? 'Tahunan' : 'Yearly') : (locale === 'id' ? 'Bulanan' : 'Monthly')})
                </p>
              </div>
              <span className="text-xl font-black text-blue-600 dark:text-[#A8C7FA]">
                {formatRupiah(amount)}
              </span>
            </div>

            <div className="text-xs font-bold text-gray-500 dark:text-[#C4C7C5] space-y-2">
              <p className="flex items-center gap-2">
                <Check size={14} className="text-emerald-500" />
                {locale === 'id' ? 'Aktivasi otomatis setelah pembayaran diverifikasi' : 'Automatic activation after payment is verified'}
              </p>
              <p className="flex items-center gap-2">
                <Check size={14} className="text-emerald-500" />
                {locale === 'id' ? 'Amankan subdomain pilihan Anda' : 'Secured subdomain of your choice'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              onClick={() => handlePayPending(biz.id, pendingPlanId, cycle)}
              disabled={isOnboardingSubmitting}
              className="w-full h-12 bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-black rounded-[14px] font-bold text-[15px] shadow-md hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isOnboardingSubmitting ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm font-bold">
                    {onboardingStatus || (locale === 'id' ? 'Memproses...' : 'Processing...')}
                  </span>
                </div>
              ) : (
                <>
                  <span>{locale === 'id' ? 'Bayar Sekarang' : 'Pay Now'}</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            <button
              onClick={() => handleDowngradePlan(biz)}
              disabled={isOnboardingSubmitting}
              className="w-full h-12 bg-slate-100 hover:bg-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#333537] text-slate-800 dark:text-white rounded-[14px] font-bold text-[14px] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {locale === 'id' ? 'Ganti ke Paket Gratis (Starter)' : 'Change to Free Plan (Starter)'}
            </button>

            <button
              onClick={() => setEditMode(true)}
              disabled={isOnboardingSubmitting}
              className="w-full h-12 bg-slate-100 hover:bg-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#333537] text-slate-800 dark:text-white rounded-[14px] font-bold text-[14px] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {locale === 'id' ? 'Edit Data Toko / Kembali ke Form' : 'Edit Store Info / Go Back to Form'}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto py-12 px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-[#1E1F20] border border-gray-200 dark:border-[#444746] rounded-[28px] p-6 sm:p-8 shadow-xl relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="text-center mb-8 relative z-10">
          <div className="w-16 h-16 bg-[#A8C7FA]/10 border border-[#A8C7FA]/30 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#A8C7FA]">
            <Store size={32} />
          </div>
          <h2 className="text-[28px] font-black tracking-tight leading-tight mb-2 text-[#1D1D1F] dark:text-[#E3E3E3]">
            {locale === 'id' ? 'Buka Toko Baru' : 'Open a New Store'}
          </h2>
          <p className="text-gray-500 dark:text-[#C4C7C5] font-medium text-sm max-w-md mx-auto leading-relaxed">
            {locale === 'id'
              ? 'Isi data di bawah untuk mulai berlangganan dan membuka halaman toko publik Anda.'
              : 'Fill in the details below to start subscribing and open your public storefront.'}
          </p>
        </div>

        <form onSubmit={handleCreateBusiness} className="space-y-5 relative z-10">
          <div className="p-4 rounded-[16px] bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20">
            <p className="text-[11px] font-black uppercase tracking-wider text-blue-600 dark:text-[#A8C7FA]">
              {locale === 'id' ? 'Paket Dipilih' : 'Selected Plan'}
            </p>
            <div className="mt-1 flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-white">{activePlan.name} - {billingLabel}</p>
                <p className="mt-1 text-[11px] font-bold text-blue-700 dark:text-blue-200">
                  {selectedPlan === 'starter'
                    ? (locale === 'id' ? 'Paket gratis aktif setelah toko dibuat.' : 'The free plan is active after the store is created.')
                    : (locale === 'id' ? 'Pembayaran Midtrans otomatis dibuka setelah profil dibuat.' : 'Midtrans payment opens automatically after the profile is created.')}
                </p>
              </div>
              <span className="text-lg font-black text-blue-600 dark:text-[#A8C7FA]">
                {payableAmount ? formatRupiah(payableAmount) : 'Gratis'}
              </span>
            </div>
          </div>

          {onboardingError && (
            <div className="p-4 rounded-[14px] bg-[#FF3B30]/10 border border-[#FF3B30]/25 text-[#FF6B63] text-sm font-semibold text-center">
              {onboardingError}
            </div>
          )}

          <div className="space-y-1 text-left">
            <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
              {locale === 'id' ? 'Nama Bisnis / Toko' : 'Business / Shop Name'} *
            </label>
            <input
              type="text"
              value={newBizName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={locale === 'id' ? 'Misal: Budi Motor' : 'Example: Budi Motor'}
              required
              className="w-full h-12 px-4 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px]"
            />
          </div>

          <div className="space-y-1 text-left">
            <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
              {locale === 'id' ? 'Link URL Toko (Subdomain)' : 'Store URL (Subdomain)'} *
            </label>
            <div className="flex h-12 overflow-hidden rounded-[14px] border border-gray-200 bg-gray-50 dark:border-[#444746] dark:bg-[#131314] focus-within:ring-2 focus-within:ring-[#A8C7FA]/50 focus-within:border-[#A8C7FA]">
              <input
                type="text"
                value={subdomain}
                onChange={(e) => {
                  setSubdomainTouched(true);
                  setSubdomain(slugifySubdomain(e.target.value));
                }}
                placeholder="budi-motor"
                required
                className="min-w-0 flex-1 bg-transparent px-4 text-[15px] font-medium text-[#1D1D1F] placeholder-gray-400 outline-none dark:text-[#E3E3E3]"
              />
              <span className="flex shrink-0 items-center border-l border-gray-200 px-3 text-xs font-black text-gray-400 dark:border-[#444746]">
                .afterme.my.id
              </span>
            </div>
          </div>

          <div className="space-y-1 text-left">
            <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
              {locale === 'id' ? 'Nama Lengkap Pemilik' : 'Owner Full Name'}
            </label>
            <div className="flex h-12 items-center gap-2 rounded-[14px] border border-gray-200 bg-gray-50 px-4 dark:border-[#444746] dark:bg-[#131314]">
              <Building2 size={16} className="text-gray-400" />
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder={locale === 'id' ? 'Nama pemilik' : 'Owner name'}
                required
                className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-[#1D1D1F] placeholder-gray-400 outline-none dark:text-[#E3E3E3]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
                {locale === 'id' ? 'Nomor WhatsApp' : 'WhatsApp Number'}
              </label>
              <div className="flex h-12 items-center gap-2 rounded-[14px] border border-gray-200 bg-gray-50 px-4 dark:border-[#444746] dark:bg-[#131314]">
                <Phone size={16} className="text-gray-400" />
                <input
                  type="tel"
                  value={ownerWhatsapp}
                  onChange={(e) => setOwnerWhatsapp(e.target.value)}
                  placeholder="0812..."
                  required
                  className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-[#1D1D1F] placeholder-gray-400 outline-none dark:text-[#E3E3E3]"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
                {locale === 'id' ? 'Email Aktif' : 'Active Email'}
              </label>
              <div className="flex h-12 items-center gap-2 rounded-[14px] border border-gray-200 bg-gray-100 px-4 text-gray-500 dark:border-[#444746] dark:bg-[#282A2C]">
                <Mail size={16} className="text-gray-400" />
                <span className="min-w-0 truncate text-[14px] font-semibold">{user?.email}</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-left">
            <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
              {locale === 'id' ? 'Pilih Paket Langganan' : 'Choose Subscription Plan'}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {businessPlans.map((plan) => {
                const selected = selectedPlan === plan.id;
                const amount = monthlyPlanAmounts[plan.id as OnboardingPlanId];
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlan(plan.id as OnboardingPlanId)}
                    className={cn(
                      'rounded-[14px] border p-4 text-left transition-all active:scale-[0.98]',
                      selected
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/10 dark:border-[#A8C7FA] dark:bg-blue-500/10'
                        : 'border-gray-200 bg-gray-50 hover:border-gray-300 dark:border-[#444746] dark:bg-[#131314]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-black text-slate-950 dark:text-white">{plan.name}</p>
                        <p className="mt-1 text-xs font-bold text-gray-500 dark:text-[#C4C7C5]">
                          {amount ? `${formatRupiah(amount)}/bln` : 'Gratis'}
                        </p>
                      </div>
                      {selected && <Check size={16} className="text-blue-600 dark:text-[#A8C7FA]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedPlan !== 'starter' && (
            <div className="space-y-3 text-left">
              <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
                {locale === 'id' ? 'Siklus Penagihan' : 'Billing Cycle'}
              </label>
              <div className="grid grid-cols-2 gap-2 rounded-[14px] border border-gray-200 bg-gray-50 p-1 dark:border-[#444746] dark:bg-[#131314]">
                {(['monthly', 'yearly'] as BillingCycle[]).map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={cn(
                      'h-10 rounded-[11px] text-sm font-black transition-all active:scale-[0.98]',
                      billingCycle === cycle
                        ? 'bg-white text-blue-600 shadow-sm dark:bg-[#282A2C] dark:text-[#A8C7FA]'
                        : 'text-gray-500 hover:text-slate-900 dark:hover:text-white'
                    )}
                  >
                    {cycle === 'monthly'
                      ? (locale === 'id' ? 'Bulanan' : 'Monthly')
                      : (
                        <span className="inline-flex items-center justify-center gap-2">
                          {locale === 'id' ? 'Tahunan' : 'Yearly'}
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            {locale === 'id' ? 'Hemat' : 'Save'}
                          </span>
                        </span>
                      )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[14px] border border-blue-200 bg-blue-50 p-4 dark:border-blue-500/20 dark:bg-blue-500/10">
            <div className="space-y-1">
              <p className="text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-[#C4C7C5]">
                {selectedPlan === 'starter'
                  ? (locale === 'id' ? 'Paket Gratis Selamanya' : 'Free Forever Plan')
                  : (locale === 'id' ? `Langganan ${activePlan.name} ${billingLabel}` : `${activePlan.name} ${billingLabel} Subscription`)}
              </p>
              <p className="text-xs font-semibold leading-relaxed text-slate-700 dark:text-gray-300">
                {selectedPlan === 'starter' ? (
                  locale === 'id' ? (
                    <span className="text-[#FF3B30] font-bold">
                      Batas Sangat Ketat: Maksimal 5 Layanan, Atur Link Toko Hanya Saat Daftar (Tidak Bisa Diubah Lagi), Tidak Ada Custom Domain, serta Tidak Bisa Mini CMS dan AI CS Studio.
                    </span>
                  ) : (
                    <span className="text-[#FF3B30] font-bold">
                      Very Strict Limits: Max 5 Services, Shop Link Set Only on Registration (Cannot Be Changed Later), No Custom Domain, and No Mini CMS or AI CS Studio.
                    </span>
                  )
                ) : (
                  locale === 'id' 
                    ? 'Akses penuh dasbor owner, mini CMS, AI CS Studio, dan integrasi Payment Gateway Midtrans.' 
                    : 'Full owner dashboard access, mini CMS, AI CS Studio, and Midtrans Payment Gateway integration.'
                )}
              </p>
            </div>
            <div className="shrink-0 text-right text-lg font-black text-blue-600 dark:text-[#A8C7FA]">
              {payableAmount ? formatRupiah(payableAmount) : 'Gratis'}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
                {locale === 'id' ? 'Kategori Bisnis' : 'Category'}
              </label>
              <select
                value={newBizCategory}
                onChange={(e) => setNewBizCategory(e.target.value)}
                className="w-full h-12 px-3 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px] cursor-pointer"
              >
                {['Lifestyle', 'Services', 'Food', 'Health', 'Automotive', 'Fashion', 'Entertainment'].map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
                {locale === 'id' ? 'Jam Operasional' : 'Opening Hours'}
              </label>
              <input
                type="text"
                value={newBizHours}
                onChange={(e) => setNewBizHours(e.target.value)}
                placeholder="e.g. 09:00 - 18:00, 24 Hours"
                required
                className="w-full h-12 px-4 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px]"
              />
            </div>
          </div>

          <div className="space-y-1 text-left">
            <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
              {locale === 'id' ? 'Deskripsi Singkat' : 'Short Description'}
            </label>
            <textarea
              value={newBizDesc}
              onChange={(e) => setNewBizDesc(e.target.value)}
              placeholder={locale === 'id' ? 'Jelaskan apa yang ditawarkan toko Anda...' : 'Explain what your store offers...'}
              rows={3}
              required
              className="w-full p-4 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px] resize-none"
            />
          </div>

          <div className="space-y-3 text-left">
            <div className="flex items-center justify-between gap-3 px-1">
              <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] flex items-center gap-1.5">
                <ImageIcon size={14} />
                {locale === 'id' ? 'Gambar Toko' : 'Store Image'}
              </label>
              {selectedPlan !== 'starter' && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-black text-blue-600 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-[#A8C7FA]">
                  <Upload size={13} />
                  <span>{locale === 'id' ? 'Upload' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={event => handleImageUpload(event.target.files?.[0])}
                  />
                </label>
              )}
            </div>

            <div className="overflow-hidden rounded-[18px] border border-gray-200 dark:border-[#444746] bg-gray-50 dark:bg-[#131314]">
              <img
                src={selectedImage}
                alt={newBizName || 'Business preview'}
                className="h-40 w-full object-cover"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {businessImagePresets.map((image) => (
                <button
                  type="button"
                  key={image}
                  onClick={() => setSelectedImage(image)}
                  className={cn(
                    'h-16 overflow-hidden rounded-[14px] border-2 transition-all active:scale-[0.98]',
                    selectedImage === image
                      ? 'border-[#A8C7FA] ring-2 ring-[#A8C7FA]/30'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  )}
                >
                  <img src={image} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>

            {selectedPlan === 'starter' && (
              <p className="px-1 text-[11px] font-semibold text-gray-500 dark:text-[#C4C7C5]">
                {locale === 'id'
                  ? 'Paket gratis memakai gambar pilihan AfterMe. Upload gambar sendiri tersedia untuk paket berbayar.'
                  : 'The free plan uses AfterMe image presets. Custom image upload is available for paid plans.'}
              </p>
            )}
            {imageError && (
              <p className="px-1 text-[11px] font-bold text-red-500">{imageError}</p>
            )}
          </div>

          <div className="space-y-1 text-left">
            <label className="text-[11px] uppercase tracking-wider font-bold text-gray-500 dark:text-[#C4C7C5] block px-1">
              {locale === 'id' ? 'Alamat Lengkap' : 'Address'}
            </label>
            <input
              type="text"
              value={newBizAddress}
              onChange={(e) => setNewBizAddress(e.target.value)}
              placeholder="e.g. Jalan Sudirman No. 45, Jakarta Selatan"
              required
              className="w-full h-12 px-4 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px]"
            />
          </div>

          <button
            type="submit"
            disabled={isOnboardingSubmitting || !newBizName.trim() || !slugifySubdomain(subdomain || newBizName)}
            className="w-full h-12 mt-2 bg-black text-white dark:bg-[#A8C7FA] dark:text-black rounded-[14px] font-bold text-[15px] shadow-md hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isOnboardingSubmitting ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-sm font-bold">
                  {onboardingStatus || (locale === 'id' ? 'Memproses...' : 'Processing...')}
                </span>
              </div>
            ) : (
              <>
                <span>{selectedPlan === 'starter'
                  ? (locale === 'id' ? 'Daftar & Buka Dashboard' : 'Register & Open Dashboard')
                  : (locale === 'id' ? 'Daftar & Bayar Sekarang' : 'Register & Pay Now')}
                </span>
                <PlusCircle size={18} />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
