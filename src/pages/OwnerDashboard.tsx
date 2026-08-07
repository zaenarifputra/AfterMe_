import { useEffect, useMemo, useState } from 'react';
import { Activity, BarChart3, Calendar, CreditCard, FileText, Sliders, Sparkles, Store, Users, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Appointment, Business, BusinessPlanId, BusinessPlanOwnerFeature, QueueItem, Service, ServicePayload } from '../types';
import { useI18n } from '../lib/useI18n';
import { getBusinessPlans } from '../lib/businessPlans';
import { cn } from '../lib/utils';
import { getAuthHeaders } from '../lib/authHeaders';
import { sseManager } from '../lib/sseManager';
import { OwnerAiStudio } from './owner/OwnerAiStudio';
import { OwnerAppointments } from './owner/OwnerAppointments';
import { OwnerChatDialog } from './owner/OwnerChatDialog';
import { OwnerCustomization } from './owner/OwnerCustomization';
import { OwnerBilling } from './owner/OwnerBilling';
import { OwnerOnboarding } from './owner/OwnerOnboarding';
import { OwnerOperations } from './owner/OwnerOperations';
import { OwnerOverview } from './owner/OwnerOverview';
import { OwnerQueue } from './owner/OwnerQueue';
import { OwnerReports } from './owner/OwnerReports';
import { OwnerServices } from './owner/OwnerServices';

type OwnerTab = BusinessPlanOwnerFeature;
type OwnerNavItem = { id: OwnerTab; label: string; mobileLabel: string; icon: LucideIcon };
type CmsComponentConfig = NonNullable<NonNullable<Business['notificationSettings']>['cmsConfig']>['components'][number];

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

async function _getAuthHeaders(includeJson = true) {
  return getAuthHeaders(includeJson);
}

export function OwnerDashboard({ onExit }: { onExit?: () => void }) {
  const {
    user,
    loading,
    businesses,
    messages,
    refreshData,
    callNext,
    callSpecificQueue,
    reorderQueues,
    updateQueueNumber,
    updateNotificationSettings,
    updateAppointmentStatus,
    toggleBusinessStatus,
    sendMessage,
    updateBusinessProfile,
    addBusinessService,
    updateBusinessService,
    deleteBusinessService,
  } = useApp();
  const { tr, locale } = useI18n();
  const biz = businesses.find((b: Business) => b.ownerId === user?.id);

  const [onboardingPaymentActive, setOnboardingPaymentActive] = useState(() => {
    return sessionStorage.getItem('afterme_onboarding_payment_active') === 'true';
  });

  useEffect(() => {
    const handleActiveChange = (e: any) => {
      setOnboardingPaymentActive(e.detail?.active);
    };
    window.addEventListener('afterme:onboarding-payment-active', handleActiveChange as EventListener);
    return () => {
      window.removeEventListener('afterme:onboarding-payment-active', handleActiveChange as EventListener);
    };
  }, []);

  const [activeTab, setActiveTab] = useState<OwnerTab>('dashboard');
  const [mobileViewMode, setMobileViewMode] = useState<'menu' | 'content'>('menu');
  const [appStatusTab, setAppStatusTab] = useState<'upcoming' | 'completed' | 'cancelled'>('upcoming');
  const [showQueueHistory, setShowQueueHistory] = useState(false);
  const [bizQueues, setBizQueues] = useState<QueueItem[]>([]);
  const [bizApps, setBizApps] = useState<Appointment[]>([]);
  const [historyQueues, setHistoryQueues] = useState<QueueItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chatWith, setChatWith] = useState<{ userId: string; userName: string } | null>(null);
  const [messageDraft, setMessageDraft] = useState('');

  const [shopName, setShopName] = useState('');
  const [shopSlug, setShopSlug] = useState('');
  const [shopDesc, setShopDesc] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [shopNotes, setShopNotes] = useState('');
  const [shopHours, setShopHours] = useState('');
  const [shopImageUrl, setShopImageUrl] = useState('');
  const [shopImages, setShopImages] = useState<string[]>([]);
  const [accentColor, setAccentColor] = useState('#A8C7FA');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [cmsComponents, setCmsComponents] = useState<CmsComponentConfig[]>(() => getDefaultCmsComponents(locale));
  const [isSavingCms, setIsSavingCms] = useState(false);
  const [cmsSuccess, setCmsSuccess] = useState(false);

  const [walkinName, setWalkinName] = useState('');
  const [walkinNotes, setWalkinNotes] = useState('');
  const [walkinServices, setWalkinServices] = useState<string[]>([]);
  const [isAddingQueue, setIsAddingQueue] = useState(false);
  const [addQueueSuccess, setAddQueueSuccess] = useState(false);

  const [isAddingService, setIsAddingService] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [serviceName, setServiceName] = useState('');
  const [servicePrice, setServicePrice] = useState('');
  const [serviceDuration, setServiceDuration] = useState('');
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceInstructions, setServiceInstructions] = useState('');

  const [activeOpModule, setActiveOpModule] = useState<string | null>(null);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [csvSuccess, setCsvSuccess] = useState(false);

  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiModel, setAiModel] = useState('gemini-1.5-flash');
  const [aiTemperature, setAiTemperature] = useState(0.7);
  const [aiSystemInstruction, setAiSystemInstruction] = useState(
    'Anda adalah asisten virtual toko ini. Silakan bantu menjawab pertanyaan pelanggan mengenai jam operasional, daftar layanan, alamat, antrian, dan booking.'
  );
  const [sandboxMessages, setSandboxMessages] = useState<{ sender: 'user' | 'bot'; text: string; createdAt: number }[]>([]);
  const [sandboxInput, setSandboxInput] = useState('');
  const [isTestingAi, setIsTestingAi] = useState(false);
  const [isSavingAi, setIsSavingAi] = useState(false);
  const [aiSaveSuccess, setAiSaveSuccess] = useState(false);
  const [showConfigPanel, setShowConfigPanel] = useState(true);

  const businessPlans = useMemo(() => getBusinessPlans(locale), [locale]);
  const activePlanId = (biz?.notificationSettings?.planId ?? 'starter') as BusinessPlanId;
  const activePlan = useMemo(
    () => businessPlans.find((plan: ReturnType<typeof getBusinessPlans>[number]) => plan.id === activePlanId) ?? businessPlans[0]!,
    [activePlanId, businessPlans]
  );
  const allowedOwnerFeatures = useMemo(() => new Set(activePlan.ownerFeatures), [activePlan]);
  const canUseCms = activePlan.cmsEnabled;
  const ownerTabs = useMemo<OwnerNavItem[]>(() => [
    { id: 'dashboard', label: locale === 'id' ? 'Ringkasan' : 'Overview', mobileLabel: 'Dashboard', icon: Store },
    { id: 'queue', label: locale === 'id' ? 'Antrean Toko' : 'Live Queue', mobileLabel: 'Queue', icon: Users },
    { id: 'appointments', label: locale === 'id' ? 'Janji Temu' : 'Appointments', mobileLabel: 'Bookings', icon: Calendar },
    { id: 'services', label: locale === 'id' ? 'Layanan & Menu' : 'Services & Menu', mobileLabel: 'Services', icon: FileText },
    { id: 'reports', label: locale === 'id' ? 'Laporan Analisis' : 'Analytics & Charts', mobileLabel: 'Reports', icon: BarChart3 },
    { id: 'operations', label: locale === 'id' ? 'Enterprise Hub' : 'Enterprise Modules', mobileLabel: 'Modules', icon: Activity },
    { id: 'customization', label: locale === 'id' ? 'Mini CMS & Tema' : 'Mini CMS & Theme', mobileLabel: 'CMS', icon: Sliders },
    { id: 'billing', label: locale === 'id' ? 'Paket & Billing' : 'Plan & Billing', mobileLabel: 'Billing', icon: CreditCard },
    { id: 'ai_studio', label: 'AI CS Studio', mobileLabel: 'AI Studio', icon: Sparkles },
  ], [locale]);
  const visibleOwnerTabs = useMemo(
    () => ownerTabs.filter((tab: OwnerNavItem) => allowedOwnerFeatures.has(tab.id)),
    [allowedOwnerFeatures, ownerTabs]
  );
  const visibleCmsComponents = useMemo(() => cmsComponents.filter((component: CmsComponentConfig) => component.enabled), [cmsComponents]);
  const totalGrossRevenue = useMemo(() => {
    return historyQueues
      .filter((queue: QueueItem) => queue.status === 'completed')
      .reduce((sum: number, queue: QueueItem) => {
        const queueTotal = queue.services.reduce((serviceSum: number, serviceId: string) => {
          const service = biz?.services.find((item: Service) => item.id === serviceId);
          return serviceSum + (service?.price ?? 0);
        }, 0);
        return sum + queueTotal;
      }, 0);
  }, [biz?.services, historyQueues]);
  const totalServedToday = historyQueues.filter((queue: QueueItem) => queue.status === 'completed').length;
  const averageTicket = totalServedToday ? Math.round(totalGrossRevenue / totalServedToday) : 0;
  const chartData = useMemo(() => {
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return labels.map((label, index) => ({
      day: label,
      queues: Math.max(1, Math.round((historyQueues.length + bizQueues.length) / 7) + index),
      revenue: Math.max(0, averageTicket * (index + 1)),
    }));
  }, [averageTicket, bizQueues.length, historyQueues.length]);

  const fetchQueues = async () => {
    if (!biz) return;
    try {
      const res = await fetch(`/api/queues/business/${biz.id}`, { headers: await getAuthHeaders(false) });
      if (!res.ok) throw new Error('Failed to fetch queues');
      const data: QueueItem[] = await res.json();
      setBizQueues(data.filter(q => ['waiting', 'calling', 'ongoing'].includes(q.status)).sort((a, b) => a.queueNumber - b.queueNumber));
      setHistoryQueues(data.filter(q => ['completed', 'cancelled'].includes(q.status)).sort((a, b) => b.createdAt - a.createdAt));
    } catch (error) {
      console.error('Failed to fetch business queues', error);
    }
  };

  const fetchApps = async () => {
    if (!biz) return;
    try {
      const res = await fetch(`/api/appointments/business/${biz.id}`, { headers: await getAuthHeaders(false) });
      if (!res.ok) throw new Error('Failed to fetch appointments');
      const data: Appointment[] = await res.json();
      setBizApps(data.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)));
    } catch (error) {
      console.error('Failed to fetch business appointments', error);
    }
  };

  useEffect(() => {
    if (!biz) return;
    setShopName(biz.name);
    setShopSlug(biz.slug ?? '');
    setShopDesc(biz.description);
    setShopAddress(biz.address ?? '');
    setShopNotes(biz.visitNotes ?? '');
    setShopHours(biz.openingHours ?? '09:00 - 19:00');
    setShopImageUrl(biz.imageUrl ?? '');
    setShopImages(Array.isArray(biz.images) ? biz.images : []);
    setAiEnabled(biz.notificationSettings?.aiEnabled ?? false);
    setAiModel(biz.notificationSettings?.aiModel ?? 'gemini-1.5-flash');
    setAiTemperature(biz.notificationSettings?.aiTemperature ?? 0.7);
    setAiSystemInstruction(
      biz.notificationSettings?.aiSystemInstruction ??
      'Anda adalah asisten virtual toko ini. Silakan bantu menjawab pertanyaan pelanggan mengenai jam operasional, daftar layanan, alamat, antrian, dan booking.'
    );
    const savedCmsComponents = biz.notificationSettings?.cmsConfig?.components;
    setCmsComponents(savedCmsComponents?.length ? savedCmsComponents : getDefaultCmsComponents(locale));
  }, [biz, locale]);

  useEffect(() => {
    if (biz && !allowedOwnerFeatures.has(activeTab)) {
      setActiveTab('dashboard');
      setActiveOpModule(null);
    }
  }, [activeTab, allowedOwnerFeatures, biz]);

  useEffect(() => {
    if (!biz) return;
    const pendingPlan = localStorage.getItem('afterme_pending_plan_checkout');
    if (pendingPlan === 'growth' || pendingPlan === 'pro') {
      setActiveTab('billing');
      setMobileViewMode('content');
    }
  }, [biz?.id]);

  useEffect(() => {
    if (!biz) return;
    void fetchQueues();
    void fetchApps();

    // Shared SSE with auto-reconnect
    const unsubscribe = sseManager.subscribe((data) => {
      if (data.type === 'update') {
        void fetchQueues();
        void fetchApps();
      }
    });
    return unsubscribe;
  }, [biz?.id]);

  const handleCallNext = async () => {
    if (!biz || isProcessing) return;
    setIsProcessing(true);
    try {
      await callNext(biz.id);
      await fetchQueues();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCallSpecific = async (queueId: string) => {
    if (!biz || isProcessing) return;
    setIsProcessing(true);
    try {
      await callSpecificQueue(biz.id, queueId);
      await fetchQueues();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompleteQueue = async (queueId: string) => {
    await fetch('/api/owner/complete', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ queueId }),
    });
    await fetchQueues();
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    if (!biz) return;
    const nextQueues = [...bizQueues];
    if (direction === 'up' && index > 0) {
      [nextQueues[index - 1], nextQueues[index]] = [nextQueues[index], nextQueues[index - 1]];
    } else if (direction === 'down' && index < nextQueues.length - 1) {
      [nextQueues[index + 1], nextQueues[index]] = [nextQueues[index], nextQueues[index + 1]];
    } else {
      return;
    }
    setBizQueues(nextQueues);
    await reorderQueues(biz.id, nextQueues.map(queue => queue.id));
  };

  const handleUpdateNumber = async (queueId: string, current: number) => {
    const value = window.prompt(locale === 'id' ? 'Masukkan nomor antrean baru:' : 'Enter new queue number:', current.toString());
    const nextNumber = Number.parseInt(value ?? '', 10);
    if (!Number.isNaN(nextNumber)) {
      await updateQueueNumber(queueId, nextNumber);
      await fetchQueues();
    }
  };

  const handleSendMessage = async () => {
    if (!chatWith || !messageDraft.trim() || !biz) return;
    await sendMessage(biz.id, messageDraft.trim(), 'chat');
    setMessageDraft('');
    setChatWith(null);
  };

  const handleSaveProfile = async () => {
    if (!biz) return;
    if (!shopName?.trim() || !shopDesc?.trim() || !shopAddress?.trim() || !shopHours?.trim() || !shopSlug?.trim()) {
      setProfileError(locale === 'id' ? 'Semua kolom form (Nama, Link, Deskripsi, Alamat, Jam Buka) wajib diisi.' : 'All fields (Name, Link, Description, Address, Opening Hours) are required.');
      return;
    }
    setIsSavingProfile(true);
    setProfileSuccess(false);
    setProfileError('');
    try {
      await updateBusinessProfile(biz.id, {
        slug: shopSlug,
        name: shopName,
        description: shopDesc,
        address: shopAddress,
        visitNotes: shopNotes,
        openingHours: shopHours,
        imageUrl: shopImageUrl,
        images: shopImages,
      });
      setProfileSuccess(true);
      window.setTimeout(() => setProfileSuccess(false), 2500);
    } catch (error: any) {
      setProfileError(error?.message || (locale === 'id' ? 'Gagal menyimpan profil toko.' : 'Unable to save shop profile.'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveCmsComponents = async () => {
    if (!biz || !canUseCms) return;
    setIsSavingCms(true);
    setCmsSuccess(false);
    try {
      await updateNotificationSettings(biz.id, { cmsConfig: { components: cmsComponents } });
      setCmsSuccess(true);
      window.setTimeout(() => setCmsSuccess(false), 2500);
    } finally {
      setIsSavingCms(false);
    }
  };

  const handleAddManualQueue = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!biz || walkinServices.length === 0) return;
    setIsAddingQueue(true);
    setAddQueueSuccess(false);
    try {
      const res = await fetch('/api/owner/queues/manual', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          businessId: biz.id,
          userName: walkinName || (locale === 'id' ? 'Pelanggan Walk-in' : 'Walk-in Guest'),
          serviceIds: walkinServices,
          serviceNotes: walkinNotes ? { general: walkinNotes } : {},
        }),
      });
      if (!res.ok) throw new Error('Failed to add manual queue');
      setAddQueueSuccess(true);
      setWalkinName('');
      setWalkinNotes('');
      setWalkinServices([]);
      await fetchQueues();
      window.setTimeout(() => setAddQueueSuccess(false), 2500);
    } finally {
      setIsAddingQueue(false);
    }
  };

  const handleSaveService = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!biz || !serviceName.trim() || !servicePrice || !serviceDuration) return;
    const serviceData: ServicePayload = {
      name: serviceName.trim(),
      price: Number.parseFloat(servicePrice),
      duration: Number.parseInt(serviceDuration, 10),
      description: serviceDesc,
      instructions: serviceInstructions,
    };
    if (editingService) {
      await updateBusinessService(editingService.id, serviceData);
    } else {
      await addBusinessService(biz.id, serviceData);
    }
    setIsAddingService(false);
    setEditingService(null);
    setServiceName('');
    setServicePrice('');
    setServiceDuration('');
    setServiceDesc('');
    setServiceInstructions('');
    await refreshData();
  };

  const handleEditServiceClick = (service: Service) => {
    setEditingService(service);
    setServiceName(service.name);
    setServicePrice(service.price.toString());
    setServiceDuration(service.duration.toString());
    setServiceDesc(service.description ?? '');
    setServiceInstructions(service.instructions ?? '');
    setIsAddingService(true);
  };

  const handleDeleteServiceClick = async (serviceId: string) => {
    if (!window.confirm(locale === 'id' ? 'Hapus layanan ini?' : 'Delete this service?')) return;
    await deleteBusinessService(serviceId);
    await refreshData();
  };

  const handleSaveAiConfig = async () => {
    if (!biz) return;
    setIsSavingAi(true);
    setAiSaveSuccess(false);
    try {
      await updateNotificationSettings(biz.id, { aiEnabled, aiModel, aiTemperature, aiSystemInstruction });
      setAiSaveSuccess(true);
      window.setTimeout(() => setAiSaveSuccess(false), 2500);
    } finally {
      setIsSavingAi(false);
    }
  };

  const handleTestSandbox = async () => {
    if (!biz || !sandboxInput.trim()) return;
    const userText = sandboxInput.trim();
    setSandboxInput('');
    setSandboxMessages((prev: typeof sandboxMessages) => [...prev, { sender: 'user' as const, text: userText, createdAt: Date.now() }]);
    setIsTestingAi(true);
    try {
      const res = await fetch('/api/ai-studio/test', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          message: userText,
          systemInstruction: aiSystemInstruction,
          model: aiModel,
          temperature: aiTemperature,
          businessId: biz.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      setSandboxMessages((prev: typeof sandboxMessages) => [...prev, {
        sender: 'bot',
        text: data.text || (locale === 'id' ? 'Tidak ada respons.' : 'No response.'),
        createdAt: Date.now(),
      }]);
    } finally {
      setIsTestingAi(false);
    }
  };

  const handleDownloadCSV = () => {
    setDownloadingCsv(true);
    const rows = [
      ['Receipt No', 'Customer Name', 'Services Count', 'Status', 'Date Time'],
      ...historyQueues.map((queue: QueueItem) => [
        queue.id,
        queue.userName,
        String(queue.services.length),
        queue.status,
        new Date(queue.createdAt).toISOString(),
      ]),
    ];
    const csv = rows.map(row => row.map((value: string | number) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${biz?.name ?? 'afterme'}-queues.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadingCsv(false);
    setCsvSuccess(true);
    window.setTimeout(() => setCsvSuccess(false), 2500);
  };

  const handleSimulateWalkin = async () => {
    if (!biz || biz.services.length === 0) return;
    const service = biz.services[Math.floor(Math.random() * biz.services.length)];
    const names = ['Budi Santoso', 'Siti Aminah', 'Rian Hidayat', 'Dewi Lestari'];
    const name = names[Math.floor(Math.random() * names.length)];
    await fetch('/api/owner/queues/manual', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ businessId: biz.id, userName: name, serviceIds: [service.id], serviceNotes: {} }),
    });
    await fetchQueues();
  };

  if (loading) {
    return <div className="py-20 text-center text-sm font-bold text-slate-500 dark:text-[#C4C7C5]">Loading owner dashboard...</div>;
  }

  const isPendingPayment = biz && 
    (biz.notificationSettings?.selectedPlan === 'growth' || biz.notificationSettings?.selectedPlan === 'pro') &&
    biz.notificationSettings?.planId === 'starter';

  if (!biz || isPendingPayment || onboardingPaymentActive) {
    return <OwnerOnboarding biz={biz} />;
  }

  return (
    <div className="w-full text-black dark:text-[#E3E3E3]">
      <div className="flex flex-col md:flex-row gap-8 items-start w-full relative">
        
        {/* SIDEBAR (Left Column) */}
        <div className={cn(
          "w-full md:w-[280px] shrink-0 space-y-6 md:block", 
          mobileViewMode !== 'menu' ? "hidden" : "block"
        )}>
          {/* Shop Profile Card */}
          <div className="bg-white dark:bg-[#1E1F20]/60 border border-slate-200/80 dark:border-[#303134] rounded-[24px] p-6 text-center shadow-sm">
            <div className="w-20 h-20 bg-[#A8C7FA] text-[#131314] rounded-full flex items-center justify-center mx-auto text-[28px] font-black border-4 border-slate-100 dark:border-[#282A2C] mb-4 shadow-sm select-none">
              {biz.name.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-[20px] font-black text-slate-950 dark:text-white truncate">{biz.name}</h2>
            <span className="inline-flex mt-2 rounded-full bg-blue-50 dark:bg-blue-500/10 px-3 py-1 text-[11px] font-black text-blue-600 dark:text-[#A8C7FA] uppercase tracking-wider">
              {activePlan.name} Plan
            </span>
          </div>

          {/* Navigation Menu Links */}
          <div className="bg-white dark:bg-[#1E1F20]/60 border border-slate-200/80 dark:border-[#303134] rounded-[24px] p-3.5 space-y-1.5 shadow-sm">
            {visibleOwnerTabs.map(tab => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileViewMode('content');
                  }}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer text-left active:scale-[0.98]",
                    active 
                      ? "bg-black text-white dark:bg-[#A8C7FA] dark:text-[#131314] font-black shadow-sm"
                      : "hover:bg-slate-50 dark:hover:bg-[#282A2C] text-slate-700 dark:text-[#C4C7C5]"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "p-2 rounded-xl transition-colors",
                      active ? "bg-white/10 dark:bg-black/10" : "text-blue-500 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10"
                    )}>
                      <Icon size={18} />
                    </div>
                    <span className="text-[14px] font-bold">{tab.label}</span>
                  </div>
                  <ChevronRight size={16} className={cn("opacity-60", active && "rotate-90 md:rotate-0")} />
                </button>
              );
            })}

            {/* Back to Customer view */}
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-blue-50 dark:hover:bg-blue-950/20 text-blue-600 dark:text-blue-400 transition-all cursor-pointer text-left active:scale-[0.98]"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-500/10">
                    <LogOut size={18} />
                  </div>
                  <span className="text-[14px] font-bold">
                    {locale === 'id' ? 'Keluar Dasbor' : 'Exit Dashboard'}
                  </span>
                </div>
                <ChevronRight size={16} className="opacity-60" />
              </button>
            )}
          </div>
        </div>

        {/* CONTENT AREA (Right Column) */}
        <div className={cn(
          "flex-1 w-full bg-white dark:bg-[#1E1F20]/60 border border-slate-200/80 dark:border-[#303134] rounded-[28px] p-6 sm:p-8 min-h-[500px] shadow-sm md:block",
          mobileViewMode === 'menu' ? "hidden" : "block"
        )}>
          {/* Back button for mobile view */}
          {mobileViewMode === 'content' && (
            <button 
              type="button"
              onClick={() => setMobileViewMode('menu')}
              className="md:hidden flex items-center gap-1.5 text-blue-600 dark:text-[#A8C7FA] hover:underline font-bold text-sm mb-6 cursor-pointer"
            >
              <ChevronLeft size={18} />
              {locale === 'id' ? 'Kembali ke Menu' : 'Back to Dashboard Menu'}
            </button>
          )}

          <main className="w-full h-full">
            {activeTab === 'dashboard' && (
              <OwnerOverview
                locale={locale}
                biz={biz}
                bizQueues={bizQueues}
                bizApps={bizApps}
                historyQueues={historyQueues}
                totalGrossRevenue={totalGrossRevenue}
                canUseCms={canUseCms}
                visibleCmsComponents={visibleCmsComponents}
                toggleBusinessStatus={toggleBusinessStatus}
                isProcessing={isProcessing}
                handleCallNext={handleCallNext}
                handleCompleteQueue={handleCompleteQueue}
              />
            )}
            {activeTab === 'queue' && (
              <OwnerQueue
                locale={locale}
                biz={biz}
                bizQueues={bizQueues}
                historyQueues={historyQueues}
                showQueueHistory={showQueueHistory}
                setShowQueueHistory={setShowQueueHistory}
                handleMove={handleMove}
                handleUpdateNumber={handleUpdateNumber}
                setChatWith={setChatWith}
                handleCompleteQueue={handleCompleteQueue}
                handleCallSpecific={handleCallSpecific}
                isProcessing={isProcessing}
                walkinName={walkinName}
                setWalkinName={setWalkinName}
                walkinServices={walkinServices}
                setWalkinServices={setWalkinServices}
                walkinNotes={walkinNotes}
                setWalkinNotes={setWalkinNotes}
                isAddingQueue={isAddingQueue}
                addQueueSuccess={addQueueSuccess}
                handleAddManualQueue={handleAddManualQueue}
              />
            )}
            {activeTab === 'appointments' && (
              <OwnerAppointments
                locale={locale}
                biz={biz}
                bizApps={bizApps}
                appStatusTab={appStatusTab}
                setAppStatusTab={setAppStatusTab}
                updateAppointmentStatus={updateAppointmentStatus}
              />
            )}
            {activeTab === 'services' && (
              <OwnerServices
                locale={locale}
                biz={biz}
                isAddingService={isAddingService}
                setIsAddingService={setIsAddingService}
                editingService={editingService}
                setEditingService={setEditingService}
                serviceName={serviceName}
                setServiceName={setServiceName}
                servicePrice={servicePrice}
                setServicePrice={setServicePrice}
                serviceDuration={serviceDuration}
                setServiceDuration={setServiceDuration}
                serviceDesc={serviceDesc}
                setServiceDesc={setServiceDesc}
                serviceInstructions={serviceInstructions}
                setServiceInstructions={setServiceInstructions}
                handleSaveService={handleSaveService}
                handleEditServiceClick={handleEditServiceClick}
                handleDeleteServiceClick={handleDeleteServiceClick}
              />
            )}
            {activeTab === 'reports' && (
              <OwnerReports
                locale={locale}
                biz={biz}
                historyQueues={historyQueues}
                totalGrossRevenue={totalGrossRevenue}
                totalServedToday={totalServedToday}
                averageTicket={averageTicket}
                chartData={chartData}
                downloadingCsv={downloadingCsv}
                csvSuccess={csvSuccess}
                handleDownloadCSV={handleDownloadCSV}
                handleSimulateWalkin={handleSimulateWalkin}
              />
            )}
            {activeTab === 'operations' && (
              <OwnerOperations locale={locale} activeOpModule={activeOpModule} setActiveOpModule={setActiveOpModule} />
            )}
            {activeTab === 'customization' && (
              <OwnerCustomization
                locale={locale}
                biz={biz}
                shopName={shopName}
                setShopName={setShopName}
                shopSlug={shopSlug}
                setShopSlug={setShopSlug}
                shopDesc={shopDesc}
                setShopDesc={setShopDesc}
                shopHours={shopHours}
                setShopHours={setShopHours}
                shopAddress={shopAddress}
                setShopAddress={setShopAddress}
                shopNotes={shopNotes}
                setShopNotes={setShopNotes}
                shopImageUrl={shopImageUrl}
                setShopImageUrl={setShopImageUrl}
                shopImages={shopImages}
                setShopImages={setShopImages}
                accentColor={accentColor}
                setAccentColor={setAccentColor}
                canUseCms={canUseCms}
                cmsComponents={cmsComponents}
                setCmsComponents={setCmsComponents}
                handleSaveCmsComponents={handleSaveCmsComponents}
                isSavingCms={isSavingCms}
                cmsSuccess={cmsSuccess}
                handleSaveProfile={handleSaveProfile}
                isSavingProfile={isSavingProfile}
                profileSuccess={profileSuccess}
                profileError={profileError}
              />
            )}
            {activeTab === 'billing' && (
              <OwnerBilling
                locale={locale}
                biz={biz}
                activePlanId={activePlanId}
                businessPlans={businessPlans}
                refreshData={refreshData}
              />
            )}
            {activeTab === 'ai_studio' && (
              <OwnerAiStudio
                locale={locale}
                biz={biz}
                aiEnabled={aiEnabled}
                setAiEnabled={setAiEnabled}
                aiModel={aiModel}
                setAiModel={setAiModel}
                aiTemperature={aiTemperature}
                setAiTemperature={setAiTemperature}
                aiSystemInstruction={aiSystemInstruction}
                setAiSystemInstruction={setAiSystemInstruction}
                handleSaveAiConfig={handleSaveAiConfig}
                isSavingAi={isSavingAi}
                aiSaveSuccess={aiSaveSuccess}
                showConfigPanel={showConfigPanel}
                setShowConfigPanel={setShowConfigPanel}
                sandboxMessages={sandboxMessages}
                setSandboxMessages={setSandboxMessages}
                sandboxInput={sandboxInput}
                setSandboxInput={setSandboxInput}
                isTestingAi={isTestingAi}
                handleTestSandbox={handleTestSandbox}
              />
            )}
          </main>
        </div>
      </div>

      <OwnerChatDialog
        chatWith={chatWith}
        setChatWith={setChatWith}
        messages={messages}
        messageDraft={messageDraft}
        setMessageDraft={setMessageDraft}
        handleSendMessage={handleSendMessage}
      />
    </div>
  );
}
