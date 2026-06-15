import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, CreditCard, Loader2, ShieldCheck, Store, Webhook } from 'lucide-react';
import { Card } from '../../components/ui/Base';
import { supabase } from '../../lib/supabase';
import { cn, formatPrice } from '../../lib/utils';
import type { Business, BusinessPlan, BusinessPlanId } from '../../types';

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

interface OwnerBillingProps {
  locale: 'en' | 'id';
  biz: Business;
  activePlanId: BusinessPlanId;
  businessPlans: BusinessPlan[];
  refreshData: () => Promise<void>;
}

const planAmounts: Record<BusinessPlanId, number> = {
  starter: 0,
  growth: 99000,
  pro: 249000,
};

type BillingCycle = 'monthly' | 'yearly';

function getPlanAmount(planId: BusinessPlanId, cycle: BillingCycle) {
  const monthly = planAmounts[planId] || 0;
  return cycle === 'yearly' ? monthly * 10 : monthly;
}

async function getAuthHeaders() {
  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (data.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;
  return headers;
}

function loadMidtransSnap(clientKey: string, isProduction: boolean) {
  return new Promise<void>((resolve, reject) => {
    const scriptId = 'midtrans-snap-js';
    const src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (existing && existing.src === src && existing.getAttribute('data-client-key') === clientKey) {
      if (window.snap) resolve();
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

function slugifyStore(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function getStorefrontUrl(biz: Business) {
  const slug = biz.slug || slugifyStore(biz.name);
  if (!slug) return '/';

  const configuredDomain = (import.meta.env.VITE_APP_DOMAIN || 'afterme.my.id').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const { protocol, hostname, port } = window.location;

  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `${protocol}//${slug}.localhost${port ? `:${port}` : ''}`;
  }

  if (configuredDomain && (hostname === configuredDomain || hostname.endsWith(`.${configuredDomain}`))) {
    return `https://${slug}.${configuredDomain}`;
  }

  return `/t/${slug}`;
}

export function OwnerBilling({ locale, biz, activePlanId, businessPlans, refreshData }: OwnerBillingProps) {
  const [processingPlan, setProcessingPlan] = useState<BusinessPlanId | null>(null);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(() => localStorage.getItem('afterme_pending_billing_cycle') === 'yearly' ? 'yearly' : 'monthly');
  const [notice, setNotice] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);
  const [midtransConfig, setMidtransConfig] = useState<{ midtransConfigured: boolean; hasServerKey: boolean; hasClientKey: boolean } | null>(null);
  const [autoCheckoutPlan, setAutoCheckoutPlan] = useState<BusinessPlanId | null>(() => {
    const pendingPlan = localStorage.getItem('afterme_pending_plan_checkout');
    return pendingPlan === 'growth' || pendingPlan === 'pro' ? pendingPlan : null;
  });

  const activePlan = useMemo(
    () => businessPlans.find(plan => plan.id === activePlanId) ?? businessPlans[0]!,
    [activePlanId, businessPlans]
  );

  const subscription = biz.notificationSettings?.subscription;
  const selectedPendingPlan = biz.notificationSettings?.selectedPlan;
  const pendingPlanId: BusinessPlanId | null = activePlanId === 'starter' && (selectedPendingPlan === 'growth' || selectedPendingPlan === 'pro')
    ? selectedPendingPlan
    : null;
  const pendingPlan = pendingPlanId ? businessPlans.find(plan => plan.id === pendingPlanId) : null;

  useEffect(() => {
    let mounted = true;
    fetch('/api/subscriptions/config')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (mounted && data) setMidtransConfig(data);
      })
      .catch(() => {
        if (mounted) setMidtransConfig(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleCheckout = async (planId: BusinessPlanId, cycle: BillingCycle = billingCycle) => {
    if (planId === 'starter') return;
    if (midtransConfig && !midtransConfig.midtransConfigured) {
      setNotice({
        type: 'error',
        text: locale === 'id'
          ? 'Midtrans belum terbaca oleh server. Cek MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di hosting, lalu restart aplikasi.'
          : 'Midtrans is not available on the server. Check MIDTRANS_SERVER_KEY and MIDTRANS_CLIENT_KEY in hosting, then restart the app.',
      });
      return;
    }
    setProcessingPlan(planId);
    setNotice(null);

    try {
      const response = await fetch('/api/subscriptions/checkout', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ businessId: biz.id, planId, billingCycle: cycle }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'Tidak bisa membuat pembayaran.');
      if (localStorage.getItem('afterme_pending_plan_checkout') === planId) {
        localStorage.removeItem('afterme_pending_plan_checkout');
        localStorage.removeItem('afterme_pending_billing_cycle');
      }

      await loadMidtransSnap(data.clientKey, Boolean(data.isProduction));
      if (!window.snap) {
        window.location.href = data.redirectUrl;
        return;
      }

      window.snap.pay(data.token, {
        onSuccess: async () => {
          await refreshData();
          const storefrontUrl = getStorefrontUrl(biz);
          setNotice({
            type: 'success',
            text: locale === 'id'
              ? 'Pembayaran diterima. Paket aktif, membuka halaman toko...'
              : 'Payment received. Plan is active, opening storefront...',
          });
          window.setTimeout(() => {
            window.location.href = storefrontUrl;
          }, 1200);
        },
        onPending: () => {
          setNotice({
            type: 'info',
            text: locale === 'id'
              ? 'Pembayaran masih pending. Selesaikan instruksi pembayaran dari Midtrans.'
              : 'Payment is still pending. Complete the Midtrans payment instructions.',
          });
        },
        onError: () => {
          setNotice({
            type: 'error',
            text: locale === 'id'
              ? 'Pembayaran gagal diproses. Silakan coba lagi.'
              : 'Payment failed. Please try again.',
          });
        },
        onClose: () => {
          setNotice({
            type: 'info',
            text: locale === 'id'
              ? 'Checkout ditutup. Paket belum berubah sampai pembayaran berhasil.'
              : 'Checkout was closed. The plan will not change until payment succeeds.',
          });
        },
      });
    } catch (error: any) {
      setNotice({ type: 'error', text: error?.message || 'Tidak bisa membuat pembayaran.' });
    } finally {
      setProcessingPlan(null);
    }
  };

  useEffect(() => {
    if (!autoCheckoutPlan || midtransConfig === null || processingPlan) return;
    const cycle = localStorage.getItem('afterme_pending_billing_cycle') === 'yearly' ? 'yearly' : 'monthly';
    const autoKey = `afterme_auto_checkout_started_${biz.id}_${autoCheckoutPlan}`;
    if (sessionStorage.getItem(autoKey)) return;
    sessionStorage.setItem(autoKey, '1');
    setBillingCycle(cycle);
    setAutoCheckoutPlan(null);
    setNotice({
      type: 'info',
      text: locale === 'id'
        ? `Membuka checkout ${businessPlans.find(plan => plan.id === autoCheckoutPlan)?.name ?? autoCheckoutPlan} sesuai paket yang Anda pilih...`
        : `Opening ${businessPlans.find(plan => plan.id === autoCheckoutPlan)?.name ?? autoCheckoutPlan} checkout from your selected plan...`,
    });
    void handleCheckout(autoCheckoutPlan, cycle);
  }, [autoCheckoutPlan, midtransConfig, processingPlan, biz.id, businessPlans, locale]);

  useEffect(() => {
    const pendingPlan = localStorage.getItem('afterme_pending_plan_checkout');
    if (pendingPlan === 'growth' || pendingPlan === 'pro') {
      setAutoCheckoutPlan(pendingPlan);
      return;
    }
    if (pendingPlanId) {
      setAutoCheckoutPlan(pendingPlanId);
      const cycle = biz.notificationSettings?.billingCycle === 'yearly' ? 'yearly' : 'monthly';
      setBillingCycle(cycle);
      localStorage.setItem('afterme_pending_plan_checkout', pendingPlanId);
      localStorage.setItem('afterme_pending_billing_cycle', cycle);
    }
  }, [biz.id, biz.notificationSettings?.billingCycle, pendingPlanId]);

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      <div className="flex flex-col gap-2">
        <span className="text-[10px] font-black text-blue-500 dark:text-[#A8C7FA] uppercase tracking-[0.24em]">
          {locale === 'id' ? 'Paket UMKM AfterMe' : 'AfterMe SMB Plan'}
        </span>
        <h3 className="text-2xl font-black text-slate-950 dark:text-white">
          {locale === 'id' ? 'Kelola paket, pembayaran, dan akses fitur' : 'Manage plan, payment, and feature access'}
        </h3>
        <p className="max-w-2xl text-sm font-semibold leading-relaxed text-slate-500 dark:text-[#C4C7C5]">
          {locale === 'id'
            ? 'Owner dapat mendaftarkan UMKM, memilih paket, lalu membayar dengan Midtrans Snap. Setelah webhook berhasil, fitur paket otomatis aktif di dashboard.'
            : 'Owners can register their business, choose a plan, and pay with Midtrans Snap. Once the webhook succeeds, plan features activate automatically.'}
        </p>
      </div>

      {notice && (
        <div
          className={cn(
            'rounded-2xl border px-4 py-3 text-sm font-bold',
            notice.type === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300',
            notice.type === 'info' && 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300',
            notice.type === 'error' && 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300'
          )}
        >
          {notice.text}
        </div>
      )}

      {midtransConfig && !midtransConfig.midtransConfigured && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          {locale === 'id'
            ? `Midtrans belum lengkap: server key ${midtransConfig.hasServerKey ? 'ada' : 'belum ada'}, client key ${midtransConfig.hasClientKey ? 'ada' : 'belum ada'}.`
            : `Midtrans is incomplete: server key ${midtransConfig.hasServerKey ? 'found' : 'missing'}, client key ${midtransConfig.hasClientKey ? 'found' : 'missing'}.`}
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-[24px] border border-slate-200 bg-white p-4 dark:border-[#303134] dark:bg-[#1E1F20]/60 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-sm font-black text-slate-950 dark:text-white">
            {locale === 'id' ? 'Siklus Penagihan' : 'Billing Cycle'}
          </h4>
          <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-[#C4C7C5]">
            {locale === 'id' ? 'Tahunan hemat 2 bulan dari harga bulanan.' : 'Yearly saves two months from monthly pricing.'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1 dark:border-[#303134] dark:bg-[#131314]">
          {(['monthly', 'yearly'] as BillingCycle[]).map(cycle => (
            <button
              key={cycle}
              type="button"
              onClick={() => setBillingCycle(cycle)}
              className={cn(
                'h-10 min-w-[120px] rounded-xl px-4 text-xs font-black transition-all active:scale-[0.98]',
                billingCycle === cycle
                  ? 'bg-white text-blue-600 shadow-sm dark:bg-[#303134] dark:text-[#A8C7FA]'
                  : 'text-slate-500 hover:text-slate-950 dark:text-[#C4C7C5] dark:hover:text-white'
              )}
            >
              {cycle === 'monthly'
                ? (locale === 'id' ? 'Bulanan' : 'Monthly')
                : (locale === 'id' ? 'Tahunan' : 'Yearly')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-slate-950 text-white border border-slate-800 p-5 rounded-[28px] shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                {pendingPlan ? (locale === 'id' ? 'Menunggu Pembayaran' : 'Awaiting Payment') : (locale === 'id' ? 'Paket Aktif' : 'Active Plan')}
              </span>
              <h4 className="mt-2 text-2xl font-black">{pendingPlan?.name ?? activePlan.name}</h4>
              <p className="mt-1 text-sm font-semibold text-slate-400">
                {pendingPlan
                  ? (locale === 'id'
                    ? 'Paket ini sudah dipilih. Selesaikan pembayaran Midtrans agar aktif.'
                    : 'This plan is selected. Complete Midtrans payment to activate it.')
                  : activePlan.desc}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#A8C7FA] text-slate-950">
              <CreditCard size={20} />
            </div>
          </div>
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-[11px] font-black uppercase tracking-widest text-slate-500">
              {billingCycle === 'yearly'
                ? (locale === 'id' ? 'Biaya Tahunan' : 'Yearly Fee')
                : (locale === 'id' ? 'Biaya Bulanan' : 'Monthly Fee')}
            </div>
            <div className="mt-1 text-xl font-black">
              {pendingPlanId
                ? formatPrice(getPlanAmount(pendingPlanId, billingCycle))
                : planAmounts[activePlanId]
                  ? formatPrice(getPlanAmount(activePlanId, billingCycle))
                  : 'Gratis'}
            </div>
          </div>
        </Card>

        <Card className="bg-white dark:bg-[#1E1F20]/60 border border-slate-200/80 dark:border-[#303134] p-5 rounded-[28px] shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-[#A8C7FA]">
              <Store size={18} />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-950 dark:text-white">{biz.name}</h4>
              <p className="text-xs font-semibold text-slate-500 dark:text-[#C4C7C5]">{biz.category}</p>
            </div>
          </div>
          <div className="mt-5 space-y-3 text-sm font-semibold text-slate-600 dark:text-[#C4C7C5]">
            <div className="flex justify-between gap-3">
              <span>Slug</span>
              <span className="font-black text-slate-950 dark:text-white">{biz.slug || '-'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>{locale === 'id' ? 'Layanan' : 'Services'}</span>
              <span className="font-black text-slate-950 dark:text-white">{biz.services.length}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span>{locale === 'id' ? 'Alamat' : 'Address'}</span>
              <span className="max-w-[180px] truncate text-right font-black text-slate-950 dark:text-white">{biz.address || '-'}</span>
            </div>
          </div>
        </Card>

        <Card className="bg-white dark:bg-[#1E1F20]/60 border border-slate-200/80 dark:border-[#303134] p-5 rounded-[28px] shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
              <Webhook size={18} />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-950 dark:text-white">Midtrans Webhook</h4>
              <p className="text-xs font-semibold text-slate-500 dark:text-[#C4C7C5]">
                {locale === 'id' ? 'Aktivasi paket otomatis' : 'Automatic plan activation'}
              </p>
            </div>
          </div>
          <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-xs font-bold text-slate-500 dark:bg-black/20 dark:text-[#C4C7C5]">
            {subscription?.orderId ? (
              <div className="space-y-1">
                <p className="text-slate-950 dark:text-white">{subscription.orderId}</p>
                <p>{subscription.status || 'settlement'} - {subscription.amount ? formatPrice(subscription.amount) : activePlan.price}</p>
              </div>
            ) : (
              <p>
                {pendingPlan
                  ? (locale === 'id' ? `Menunggu checkout ${pendingPlan.name}.` : `Waiting for ${pendingPlan.name} checkout.`)
                  : (locale === 'id' ? 'Belum ada transaksi paket berbayar.' : 'No paid plan transaction yet.')}
              </p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {businessPlans.map(plan => {
          const isCurrent = plan.id === activePlanId;
          const isPending = plan.id === pendingPlanId;
          const isProcessing = processingPlan === plan.id;
          return (
            <Card
              key={plan.id}
              className={cn(
                'bg-white dark:bg-[#1E1F20]/60 border p-5 rounded-[28px] shadow-sm',
                plan.recommended ? 'border-blue-300 dark:border-[#A8C7FA]/50' : 'border-slate-200/80 dark:border-[#303134]'
              )}
            >
              <div className="flex min-h-[140px] flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-black text-slate-950 dark:text-white">{plan.name}</h4>
                      {plan.recommended && (
                        <span className="rounded-full bg-blue-50 px-2 py-1 text-[9px] font-black uppercase tracking-widest text-blue-600 dark:bg-blue-500/10 dark:text-[#A8C7FA]">
                          {locale === 'id' ? 'Populer' : 'Popular'}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-semibold leading-relaxed text-slate-500 dark:text-[#C4C7C5]">{plan.desc}</p>
                  </div>
                  {(isCurrent || isPending) && <ShieldCheck size={20} className={isPending ? 'text-blue-500' : 'text-emerald-500'} />}
                </div>

                <div className="mt-4">
                  <span className="text-2xl font-black text-slate-950 dark:text-white">
                    {planAmounts[plan.id] ? formatPrice(getPlanAmount(plan.id, billingCycle)) : 'Gratis'}
                  </span>
                  {plan.id !== 'starter' && (
                    <span className="ml-1 text-xs font-bold text-slate-400">
                      {billingCycle === 'yearly' ? '/thn' : '/bln'}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {plan.features.map(feature => (
                  <div key={feature} className="flex items-start gap-2 text-sm font-semibold text-slate-600 dark:text-[#C4C7C5]">
                    <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={isCurrent || plan.id === 'starter' || isProcessing || Boolean(processingPlan) || Boolean(midtransConfig && !midtransConfig.midtransConfigured)}
                onClick={() => handleCheckout(plan.id)}
                className={cn(
                  'mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-black transition-all active:scale-[0.98]',
                  isCurrent
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : plan.id === 'starter'
                      ? 'bg-slate-100 text-slate-400 dark:bg-black/20 dark:text-slate-500'
                      : 'bg-[#A8C7FA] text-slate-950 hover:bg-[#8AB4F8]',
                  (isProcessing || Boolean(processingPlan)) && 'opacity-70'
                )}
              >
                {isProcessing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : isCurrent ? (
                  locale === 'id' ? 'Paket Aktif' : 'Current Plan'
                ) : isPending ? (
                  <>
                    <span>{locale === 'id' ? 'Lanjutkan Pembayaran' : 'Continue Payment'}</span>
                    <ArrowRight size={16} />
                  </>
                ) : plan.id === 'starter' ? (
                  locale === 'id' ? 'Paket Gratis' : 'Free Plan'
                ) : (
                  <>
                    <span>{locale === 'id' ? 'Bayar dengan Midtrans' : 'Pay with Midtrans'}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </Card>
          );
        })}
      </div>

      <Card className="bg-blue-50/60 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 p-5 rounded-[28px]">
        <h4 className="text-sm font-black text-slate-950 dark:text-white">
          {locale === 'id' ? 'Alur produksi yang dipakai' : 'Production flow'}
        </h4>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[
            locale === 'id' ? 'Owner mendaftarkan UMKM dan data toko tersimpan di Supabase.' : 'Owner registers the business and store data is stored in Supabase.',
            locale === 'id' ? 'Owner memilih Growth atau Pro, lalu checkout dibuka melalui Midtrans Snap.' : 'Owner chooses Growth or Pro, then checkout opens through Midtrans Snap.',
            locale === 'id' ? 'Webhook Midtrans memverifikasi signature dan mengaktifkan fitur paket.' : 'Midtrans webhook verifies the signature and activates plan features.',
          ].map((item, index) => (
            <div key={item} className="flex gap-3 rounded-2xl bg-white/70 p-4 text-sm font-semibold text-slate-600 dark:bg-black/20 dark:text-[#C4C7C5]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#A8C7FA] text-xs font-black text-slate-950">
                {index + 1}
              </span>
              <p>{item}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
