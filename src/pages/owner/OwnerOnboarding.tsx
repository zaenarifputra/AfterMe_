import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Store, Package, Check, Loader2, PlusCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/useI18n';
import { getBusinessPlans } from '../../lib/businessPlans';
import { cn } from '../../lib/utils';

type OnboardingPlanId = 'starter' | 'growth' | 'pro';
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

export function OwnerOnboarding() {
  const { user, addBusiness } = useApp();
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

  const [selectedPlan, setSelectedPlan] = useState<OnboardingPlanId | null>(selectedPlanDraft);
  const [newBizName, setNewBizName] = useState(ownerDraft.name ?? '');
  const [newBizDesc, setNewBizDesc] = useState(ownerDraft.description ?? '');
  const [newBizCategory, setNewBizCategory] = useState(ownerDraft.category ?? 'Services');
  const [newBizHours, setNewBizHours] = useState('09:00 - 18:00');
  const [newBizAddress, setNewBizAddress] = useState(ownerDraft.address ?? '');
  const [isOnboardingSubmitting, setIsOnboardingSubmitting] = useState(false);
  const [onboardingError, setOnboardingError] = useState('');

  const businessPlans = useMemo(() => getBusinessPlans(locale), [locale]);

  const handleCreateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newBizName.trim()) return;
    setIsOnboardingSubmitting(true);
    setOnboardingError('');

    const businessId = `b_${newBizName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString().slice(-4)}`;

    try {
      await addBusiness({
        id: businessId,
        name: newBizName.trim(),
        description: newBizDesc.trim(),
        category: newBizCategory,
        openingHours: newBizHours.trim(),
        address: newBizAddress.trim(),
        ownerId: user.id,
        imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
        images: [],
        videoUrl: '',
        isOpen: true,
        visitNotes: '',
        notificationSettings: {
          enabled: true,
          minutesBefore: 60,
          messageTemplate: 'Reminder: Your appointment at {business} is at {time}.',
          planId: 'starter',
          cmsConfig: {
            components: getDefaultCmsComponents(locale),
          },
        }
      });
      localStorage.removeItem('afterme_owner_onboarding_draft');
      if (selectedPlan && selectedPlan !== 'starter') {
        localStorage.setItem('afterme_pending_plan_checkout', selectedPlan);
      }
    } catch (err: any) {
      setOnboardingError(err.message || 'Gagal membuat profil bisnis.');
    } finally {
      setIsOnboardingSubmitting(false);
    }
  };

  if (!selectedPlan) {
    return (
      <div className="w-full max-w-6xl mx-auto py-12 px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          <div className="text-center max-w-2xl mx-auto pt-8">
            <div className="w-16 h-16 bg-[#A8C7FA]/10 border border-[#A8C7FA]/30 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#A8C7FA]">
              <Package size={32} />
            </div>
            <h2 className="text-[30px] sm:text-[40px] font-black tracking-tight text-slate-950 dark:text-white">
              {locale === 'id' ? 'Pilih Paket untuk Membuka Toko' : 'Choose a Plan to Open Your Store'}
            </h2>
            <p className="text-sm sm:text-base text-slate-500 dark:text-[#C4C7C5] font-medium mt-3 leading-relaxed">
              {locale === 'id'
                ? 'Semua akun masuk sebagai pengguna biasa. Saat ingin bekerja sama sebagai pemilik usaha, pilih paket lalu daftarkan profil toko Anda di AfterMe.'
                : 'Every account signs in as a regular user. When you want to partner as a business owner, choose a plan and register your store profile on AfterMe.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {businessPlans.map((plan) => (
              <div
                key={plan.id}
                className={cn(
                  "bg-white dark:bg-[#1E1F20] border rounded-[24px] p-6 shadow-sm flex flex-col gap-5",
                  plan.id === 'growth'
                    ? "border-blue-300 dark:border-[#A8C7FA] shadow-blue-500/10"
                    : "border-gray-200 dark:border-[#444746]"
                )}
              >
                <div>
                  {plan.id === 'growth' && (
                    <span className="inline-flex mb-3 rounded-full bg-blue-50 dark:bg-blue-500/10 px-3 py-1 text-[11px] font-black text-blue-600 dark:text-[#A8C7FA] uppercase tracking-wider">
                      {locale === 'id' ? 'Rekomendasi' : 'Recommended'}
                    </span>
                  )}
                  <h3 className="text-2xl font-black text-slate-950 dark:text-white">{plan.name}</h3>
                  <p className="text-3xl font-black mt-3 text-slate-950 dark:text-white">{plan.price}</p>
                  <p className="text-sm text-slate-500 dark:text-[#C4C7C5] mt-2 font-medium">{plan.desc}</p>
                </div>

                <ul className="space-y-3 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm font-semibold text-slate-700 dark:text-[#E3E3E3]">
                      <Check size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => setSelectedPlan(plan.id)}
                  className={cn(
                    "h-12 rounded-2xl font-black text-sm transition-all active:scale-[0.98]",
                    plan.id === 'growth'
                      ? "bg-blue-600 dark:bg-[#A8C7FA] text-white dark:text-black hover:bg-blue-700 dark:hover:bg-[#8AB4F8]"
                      : "bg-black dark:bg-white text-white dark:text-black hover:opacity-90"
                  )}
                >
                  {locale === 'id' ? 'Pilih Paket & Daftar Usaha' : 'Choose Plan & Register'}
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  const activePlan = businessPlans.find(plan => plan.id === selectedPlan);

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
            {locale === 'id' ? 'Daftarkan Bisnis UMKM Anda' : 'Register Your Business'}
          </h2>
          <p className="text-gray-500 dark:text-[#C4C7C5] font-medium text-sm max-w-md mx-auto leading-relaxed">
            {locale === 'id'
              ? 'Buat profil toko Anda untuk mulai mengelola antrean pelanggan dan janji temu secara cerdas dengan asisten virtual AI.'
              : 'Create your shop profile to start managing customer queues and appointments intelligently with AI virtual assistant.'}
          </p>
        </div>

        <form onSubmit={handleCreateBusiness} className="space-y-5 relative z-10">
          {activePlan && (
            <div className="p-4 rounded-[16px] bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-blue-600 dark:text-[#A8C7FA]">
                  {locale === 'id' ? 'Paket Dipilih' : 'Selected Plan'}
                </p>
                <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">{activePlan.name} - {activePlan.price}</p>
                {selectedPlan !== 'starter' && (
                  <p className="mt-1 text-[11px] font-bold text-blue-700 dark:text-blue-200">
                    {locale === 'id'
                      ? 'Pembayaran Midtrans dilakukan setelah profil UMKM dibuat.'
                      : 'Midtrans payment starts after the business profile is created.'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="text-xs font-black text-blue-600 dark:text-[#A8C7FA] hover:underline"
              >
                {locale === 'id' ? 'Ganti' : 'Change'}
              </button>
            </div>
          )}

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
              onChange={(e) => setNewBizName(e.target.value)}
              placeholder="e.g. Barber Premium, Kedai Kopi Kita"
              required
              className="w-full h-12 px-4 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px]"
            />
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
              className="w-full p-4 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px] resize-none"
            />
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
              className="w-full h-12 px-4 rounded-[14px] bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] text-[#1D1D1F] dark:text-[#E3E3E3] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#A8C7FA]/50 focus:border-[#A8C7FA] transition-all font-medium text-[15px]"
            />
          </div>

          <button
            type="submit"
            disabled={isOnboardingSubmitting || !newBizName.trim()}
            className="w-full h-12 mt-2 bg-black text-white dark:bg-[#A8C7FA] dark:text-black rounded-[14px] font-bold text-[15px] shadow-md hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isOnboardingSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <span>{locale === 'id' ? 'Buat Toko & Buka Dashboard' : 'Create Store & Open Dashboard'}</span>
                <PlusCircle size={18} />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
