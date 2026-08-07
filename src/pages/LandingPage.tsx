import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowRight, Clock, Users, CheckCircle2, Store, Activity, 
  Smartphone, Calculator, Play, Plus, ChevronDown, Volume2,
  Coffee, Dumbbell, Sprout, Utensils, Globe,
  Instagram, MessageCircle, Menu, X
} from 'lucide-react';
import { useI18n } from '../lib/useI18n';
import { useApp } from '../context/AppContext';
import { getBusinessPlans } from '../lib/businessPlans';

interface LandingPageProps {
  onLogin: () => void;
  onBack?: () => void;
  onSetView?: (view: any) => void;
}

export function LandingPage({ onLogin, onBack, onSetView }: LandingPageProps) {
  const { locale } = useI18n();
  const { user, setLocale } = useApp();
  const [mobileLandingMenuOpen, setMobileLandingMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'fitur' | 'roi' | 'harga' | 'sandbox'>('fitur');
  const businessPlans = getBusinessPlans(locale);

  const handleGetStarted = () => {
    if (user) {
      onSetView?.('home');
    } else {
      onLogin();
    }
  };

  const handleOpenStoreFlow = (planIdOrEvent?: string | React.MouseEvent) => {
    const planId = typeof planIdOrEvent === 'string' ? planIdOrEvent : 'growth';
    try {
      localStorage.setItem('afterme_selected_plan', planId);
    } catch {}
    
    if (user) {
      onSetView?.('owner');
    } else {
      onLogin();
    }
  };

  const getLocalizedTime = (timeStr: string) => {
    if (timeStr === '05 Min Ago') return locale === 'id' ? '5 Menit Lalu' : '5 Mins Ago';
    if (timeStr === '03 Min Ago') return locale === 'id' ? '3 Menit Lalu' : '3 Mins Ago';
    if (timeStr === 'Just Now') return locale === 'id' ? 'Baru Saja' : 'Just Now';
    return timeStr;
  };

  const getLocalizedType = (typeStr: string) => {
    if (typeStr === 'Consultation') return locale === 'id' ? 'Konsultasi' : 'Consultation';
    if (typeStr === 'Therapy Session') return locale === 'id' ? 'Sesi Terapi' : 'Therapy Session';
    if (typeStr === 'Regular Checkup') return locale === 'id' ? 'Pemeriksaan Rutin' : 'Regular Checkup';
    if (typeStr === 'Billing Service') return locale === 'id' ? 'Layanan Pembayaran' : 'Billing Service';
    return typeStr;
  };

  // ROI Slider State
  const [customersPerDay, setCustomersPerDay] = useState(120);
  const [avgWaitTime, setAvgWaitTime] = useState(35);
  const [staffSalary, setStaffSalary] = useState(45000);

  // ROI Derived Math (Matching screenshot values: 120 customers, 35 mins, 45k wage -> Rp 16.537.500 savings & 525 hours saved)
  const savedHoursPerMonth = Math.round((customersPerDay * avgWaitTime * 30) / 60 * 0.25);
  const monthlySavings = Math.round(((customersPerDay * avgWaitTime * 30) / 60 * 0.175) * staffSalary);

  // Sandbox Live Simulator State
  const [currentTicket, setCurrentTicket] = useState('A-12');
  const [waitingQueue, setWaitingQueue] = useState([
    { id: '1', name: 'Budi Santoso', type: 'Consultation', time: '05 Min Ago' },
    { id: '2', name: 'Siti Aminah', type: 'Therapy Session', time: '03 Min Ago' },
    { id: '3', name: 'Rian Hidayat', type: 'Regular Checkup', time: 'Just Now' }
  ]);
  const [callHistory, setCallHistory] = useState<string[]>([]);
  const [calling, setCalling] = useState(false);

  // Form Registration State
  const [regForm, setRegForm] = useState({
    businessName: '',
    category: 'Services (Salon, Barber, Jasa)',
    address: '',
    description: '',
    ownerName: '',
    whatsapp: ''
  });
  const [regSubmitted, setRegSubmitted] = useState(false);

  // FAQ Accordion Active Index State
  const [faqOpen, setFaqOpen] = useState<Record<number, boolean>>({
    0: false,
    1: false,
    2: false,
    3: false
  });

  const toggleFaq = (idx: number) => {
    setFaqOpen(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Text-To-Speech Speech Trigger
  const triggerAudioCall = (ticket: string) => {
    if ('speechSynthesis' in window) {
      const speech = new SpeechSynthesisUtterance();
      speech.text = `Nomor antrean, ${ticket.split('').join(' ')}, silakan menuju ke counter.`;
      speech.lang = locale === 'id' ? 'id-ID' : 'en-US';
      speech.rate = 0.9;
      window.speechSynthesis.speak(speech);
    }
  };

  const handleCallNext = () => {
    if (waitingQueue.length === 0) return;
    setCalling(true);
    
    // Simulate API delay
    setTimeout(() => {
      const newTicket = `A-${parseInt(currentTicket.split('-')[1]) + 1}`;
      
      setCurrentTicket(newTicket);
      setWaitingQueue(prev => prev.slice(1));
      setCallHistory(prev => [currentTicket, ...prev].slice(0, 3));
      setCalling(false);
      triggerAudioCall(newTicket);
    }, 800);
  };

  const handleAddVirtualPax = () => {
    const names = ['Andi Wijaya', 'Dewi Lestari', 'Eko Prasetyo', 'Farida Utami', 'Guntur Wibowo'];
    const types = ['Consultation', 'Regular Checkup', 'Therapy Session', 'Billing Service'];
    const randomName = names[Math.floor(Math.random() * names.length)];
    const randomType = types[Math.floor(Math.random() * types.length)];
    
    setWaitingQueue(prev => [
      ...prev,
      {
        id: String(Date.now()),
        name: randomName,
        type: randomType,
        time: 'Just Now'
      }
    ]);
  };

  const handleRegSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegSubmitted(true);
    try {
      localStorage.setItem('afterme_owner_onboarding_draft', JSON.stringify({
        name: regForm.businessName,
        category: regForm.category,
        address: regForm.address,
        description: regForm.description,
        ownerName: regForm.ownerName,
        whatsapp: regForm.whatsapp,
      }));
      localStorage.setItem('afterme_selected_plan', 'growth');
    } catch {}
    handleOpenStoreFlow();
  };

  const handleNav = (targetView: string, isProtected = false) => {
    if (isProtected && !user) {
      onLogin();
      return;
    }

    if (onSetView) {
      onSetView(targetView as any);
    } else {
      onLogin();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#131314] text-[#1D1D1F] dark:text-[#E3E3E3] font-sans selection:bg-blue-600 selection:text-white transition-colors duration-300">

      {/* Sticky Marketing Header (Only for logged-out/guest users) */}
      {!onBack && (
        <header className="fixed top-0 left-0 right-0 w-full bg-white/80 dark:bg-[#131314]/80 backdrop-blur-md z-50 border-b border-gray-200/60 dark:border-[#444746] transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
            <div 
              className="flex items-center gap-1.5 cursor-pointer text-slate-900 dark:text-white select-none shrink-0"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <span className="font-black text-[18px] sm:text-[20px] tracking-tight">AfterMe</span>
              <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] self-end mb-1.5" />
            </div>
            
            {/* Desktop actions */}
            <div className="hidden sm:flex items-center gap-4">
              {user ? (
                <>
                  <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">
                    {locale === 'id' ? `Halo, ${user.name}` : `Hello, ${user.name}`}
                  </span>
                  <button 
                    onClick={handleOpenStoreFlow}
                    className="text-sm font-bold bg-black dark:bg-white text-white dark:text-black px-5 py-2 rounded-full hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm cursor-pointer"
                  >
                    {locale === 'id' ? 'Buka Aplikasi' : 'Open App'}
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={onLogin}
                    className="text-sm font-semibold text-gray-500 hover:text-black dark:text-[#C4C7C5] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Login
                  </button>
                  <button 
                    onClick={handleGetStarted}
                    className="text-sm font-bold bg-black dark:bg-white text-white dark:text-black px-5 py-2 rounded-full hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm cursor-pointer"
                  >
                    {locale === 'id' ? 'Mulai Sekarang' : 'Get Started'}
                  </button>
                </>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMobileLandingMenuOpen(!mobileLandingMenuOpen)}
              className="sm:hidden w-9 h-9 rounded-full bg-gray-100 dark:bg-[#1E1F20] flex items-center justify-center"
            >
              {mobileLandingMenuOpen ? <X size={18} className="text-gray-600 dark:text-[#C4C7C5]" /> : <Menu size={18} className="text-gray-600 dark:text-[#C4C7C5]" />}
            </button>
          </div>

          {/* Mobile dropdown menu */}
          {mobileLandingMenuOpen && (
            <div className="sm:hidden bg-white dark:bg-[#131314] border-t border-gray-100 dark:border-[#444746] px-4 py-3 space-y-2">
              {user ? (
                <>
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 px-2 py-1">
                    {locale === 'id' ? `Halo, ${user.name}` : `Hello, ${user.name}`}
                  </p>
                  <button 
                    onClick={() => { setMobileLandingMenuOpen(false); handleOpenStoreFlow(); }}
                    className="w-full text-sm font-bold bg-black dark:bg-white text-white dark:text-black px-5 py-2.5 rounded-full hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm cursor-pointer"
                  >
                    {locale === 'id' ? 'Buka Aplikasi' : 'Open App'}
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => { setMobileLandingMenuOpen(false); onLogin(); }}
                    className="w-full text-left text-sm font-semibold text-gray-600 dark:text-[#C4C7C5] hover:text-black dark:hover:text-white px-2 py-2 transition-colors cursor-pointer"
                  >
                    Login
                  </button>
                  <button 
                    onClick={() => { setMobileLandingMenuOpen(false); handleGetStarted(); }}
                    className="w-full text-sm font-bold bg-black dark:bg-white text-white dark:text-black px-5 py-2.5 rounded-full hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm cursor-pointer"
                  >
                    {locale === 'id' ? 'Mulai Sekarang' : 'Get Started'}
                  </button>
                </>
              )}
            </div>
          )}
        </header>
      )}

      {/* Hero Section */}
      <section className="relative pt-24 sm:pt-32 pb-16 sm:pb-24 px-4 sm:px-6 overflow-hidden">
        {/* Dotted Grid Background & Radial Glow */}
        <div className="absolute inset-0 pointer-events-none z-0">
          {/* Subtle dotted mesh grid pattern covering the entire background */}
          <div 
            className="absolute inset-0 opacity-[0.85] dark:opacity-30"
            style={{
              backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.08) 1.25px, transparent 1.25px)',
              backgroundSize: '24px 24px'
            }}
          />
          {/* Soft indigo/blue gradient center glow */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-blue-500/10 via-indigo-500/10 to-transparent blur-[120px] rounded-full" />
        </div>

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 25 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="space-y-8"
          >
            {/* Live in 58+ Cities Glassmorphism badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#F0F4FF]/60 dark:bg-blue-950/20 backdrop-blur-md border border-[#D9E2FF]/80 dark:border-blue-900/40 text-blue-600 dark:text-blue-400 rounded-full text-[11px] font-bold tracking-widest uppercase shadow-sm">
              <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
              {locale === 'id' ? 'KINI HADIR DI 58+ KOTA' : 'NOW LIVE IN 58+ CITIES'}
            </div>

            {/* Title */}
            <h1 className="text-[36px] sm:text-[52px] md:text-[76px] font-black tracking-tight leading-[1.08] text-slate-900 dark:text-white">
              {locale === 'id' ? (
                <>
                  Lewati antrean. <br />
                  <span className="text-slate-400 dark:text-slate-500 font-bold">Datang tepat waktu.</span>
                </>
              ) : (
                <>
                  Digital queues. <br />
                  <span className="text-slate-400 dark:text-slate-500 font-bold">Real-time service flow.</span>
                </>
              )}
            </h1>

            {/* Subtitle */}
            <p className="text-[15px] sm:text-[17px] text-slate-500 dark:text-[#C4C7C5] max-w-xl mx-auto leading-relaxed font-normal">
              {locale === 'id' 
                ? 'Temukan antrean tercepat di dekat Anda dan bergabung dari mana saja. Selamat datang di masa depan mengantre. Dirancang untuk mereka yang menghargai waktu.'
                : 'AfterMe helps customers join queues, book appointments, chat with merchants, and track service updates from one public store page.'
              }
            </p>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <button 
                onClick={handleGetStarted} 
                className="w-full sm:w-auto px-7 py-3.5 bg-black dark:bg-white text-white dark:text-black rounded-xl font-bold text-[14px] hover:bg-gray-800 dark:hover:bg-gray-100 transition-all flex items-center justify-center gap-2 shadow-md active:scale-98 cursor-pointer"
              >
                <span>{locale === 'id' ? 'Mulai Sekarang' : 'Get Started'}</span>
                <ArrowRight size={16} />
              </button>
              <button 
                onClick={() => setActiveTab('sandbox')} 
                className="w-full sm:w-auto px-7 py-3.5 bg-white/80 dark:bg-[#1E1F20]/80 backdrop-blur-md text-black dark:text-white rounded-xl font-bold text-[14px] hover:bg-gray-50 dark:hover:bg-[#282A2C] transition-all flex items-center justify-center gap-2 border border-slate-200 dark:border-[#444746] shadow-sm active:scale-98 cursor-pointer"
              >
                <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center pl-[2px] shrink-0">
                  <Play size={10} fill="currentColor" className="text-slate-700 dark:text-slate-200" />
                </span>
                <span>{locale === 'id' ? 'Lihat Demo' : 'Watch Demo'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trusted Brands Section */}
      <section className="py-12 border-y border-slate-200/60 dark:border-slate-800/60 bg-slate-50/20 dark:bg-slate-900/10 mb-16">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <p className="text-[10px] font-bold text-amber-700 dark:text-amber-500 tracking-[0.25em] uppercase mb-8">
            {locale === 'id' ? 'DIPERCAYA OLEH BRAND TERKEMUKA' : 'TRUSTED BY LEADING BRANDS'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-16 md:gap-20 text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
              <Coffee size={22} className="stroke-[1.5]" />
              <span className="font-semibold text-lg tracking-tight">{locale === 'id' ? 'Barbershop' : 'Barbershop'}</span>
            </div>
            <div className="flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
              <Dumbbell size={22} className="stroke-[1.5]" />
              <span className="font-semibold text-lg tracking-tight">{locale === 'id' ? 'Klinik' : 'Clinics'}</span>
            </div>
            <div className="flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
              <Sprout size={22} className="stroke-[1.5]" />
              <span className="font-semibold text-lg tracking-tight">{locale === 'id' ? 'Salon & Spa' : 'Salon & Spa'}</span>
            </div>
            <div className="flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
              <Utensils size={22} className="stroke-[1.5]" />
              <span className="font-semibold text-lg tracking-tight">{locale === 'id' ? 'Kafe & Resto' : 'Cafes & Restaurants'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <section className="px-4 sm:px-6 mb-8 sm:mb-12">
        <div className="max-w-4xl mx-auto border-b border-gray-200 dark:border-[#444746] flex overflow-x-auto no-scrollbar justify-center sm:justify-start gap-4 sm:gap-8">
          {[
            { id: 'fitur', label: locale === 'id' ? 'Fitur AfterMe' : 'AfterMe Features' },
            { id: 'roi', label: locale === 'id' ? 'Simulasi ROI' : 'ROI Simulation' },
            { id: 'harga', label: locale === 'id' ? 'Paket Owner' : 'Owner Plans' },
            { id: 'sandbox', label: locale === 'id' ? 'Demo Antrean' : 'Queue Demo' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 sm:pb-4 text-[13px] sm:text-[15px] font-bold transition-all relative whitespace-nowrap shrink-0 ${
                activeTab === tab.id 
                  ? 'text-blue-600 dark:text-blue-400' 
                  : 'text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-white'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div layoutId="activeSaaSTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Tab Panel Contents */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-24 max-w-5xl mx-auto">
        <AnimatePresence mode="wait">
          
          {/* TAB 1: FITUR TOKO */}
          {activeTab === 'fitur' && (
            <motion.div 
              key="fitur" 
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-12"
            >
              {/* Onboarding Intro for Business Owners */}
              <div className="text-center max-w-3xl mx-auto space-y-4 pt-6">
                <span className="inline-block px-4 py-1.5 bg-gradient-to-r from-blue-500/10 to-indigo-500/10 dark:from-blue-400/15 dark:to-indigo-400/15 border border-blue-200/50 dark:border-blue-800/30 text-blue-600 dark:text-blue-400 text-[10.5px] font-black tracking-widest uppercase rounded-full shadow-sm">
                  {locale === 'id' ? 'Kemitraan Pemilik Bisnis & UMKM' : 'Business Owner & SMB Partnership'}
                </span>
                <h2 className="text-[32px] md:text-[42px] font-black tracking-tight leading-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 dark:from-white dark:via-blue-100 dark:to-white bg-clip-text text-transparent">
                  {locale === 'id' 
                    ? 'Tingkatkan Layanan & Majukan Bisnis Anda Bersama AfterMe' 
                    : 'Manage Queues, Bookings, Store Pages, and Customer Chats in AfterMe'}
                </h2>
                <p className="text-sm md:text-[16px] text-slate-500 dark:text-[#C4C7C5] leading-relaxed max-w-2xl mx-auto font-medium">
                  {locale === 'id'
                    ? 'Dirancang khusus untuk pemilik usaha (Barbershop, Klinik, Kafe, Jasa, dll.) yang ingin mendigitalisasi antrean fisik. AfterMe memudahkan staf mengelola panggilan pelanggan secara realtime sekaligus menghemat waktu berharga pelanggan Anda.'
                    : 'Designed for merchants that need a public store website, digital queue, appointment booking, customer chat, owner dashboard, analytics, and subscription plans in one connected system.'}
                </p>
              </div>

              {/* Feature Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
                {/* Card 1: Virtual Counter */}
                <div className="bg-white/60 dark:bg-[#1E1F20]/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-[32px] p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] hover:shadow-2xl hover:border-blue-500/40 dark:hover:border-blue-400/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group cursor-pointer">
                  <div>
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500/10 to-indigo-500/10 border border-blue-200/30 dark:border-blue-800/20 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-300">
                      <Store size={24} />
                    </div>
                    <h3 className="text-[20px] font-black text-slate-850 dark:text-white mb-3 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-250">
                      {locale === 'id' ? 'Dasbor Owner Realtime' : 'Realtime Owner Dashboard'}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-[#C4C7C5] mb-6 leading-relaxed">
                      {locale === 'id' 
                        ? 'Kelola antrean, janji temu, layanan, chat pelanggan, laporan, dan link toko publik dari satu dashboard owner.'
                        : 'Manage queues, appointments, services, customer chat, reports, and public store links from one owner dashboard.'}
                    </p>
                  </div>
                  <ul className="space-y-3 text-sm text-slate-650 dark:text-[#C4C7C5] pt-4 border-t border-slate-100 dark:border-slate-800/60">
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" /> 
                      <span className="font-bold text-slate-700 dark:text-[#E3E3E3]">{locale === 'id' ? 'Multi-Konter Staf Nyata' : 'Multi-Counter Real Staff'}</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" /> 
                      <span className="font-bold text-slate-700 dark:text-[#E3E3E3]">{locale === 'id' ? 'Sound Pemanggil Suara Terpadu' : 'Integrated Voice Announcement Sound'}</span>
                    </li>
                  </ul>
                </div>

                {/* Card 2: QR Check-In */}
                <div className="bg-white/60 dark:bg-[#1E1F20]/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-[32px] p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] hover:shadow-2xl hover:border-purple-500/40 dark:hover:border-purple-400/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group cursor-pointer">
                  <div>
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-200/30 dark:border-purple-800/20 text-purple-600 dark:text-purple-400 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-300">
                      <Smartphone size={24} />
                    </div>
                    <h3 className="text-[20px] font-black text-slate-850 dark:text-white mb-3 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors duration-250">
                      {locale === 'id' ? 'Website Toko & Link Publik' : 'Public Store Website & Link'}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-[#C4C7C5] mb-6 leading-relaxed">
                      {locale === 'id'
                        ? 'Setiap toko punya halaman publik sendiri berisi profil, layanan, galeri, chat, booking, dan antrean. Owner bisa mengatur slug seperti toko.afterme.my.id.'
                        : 'Every merchant gets a public store page with profile, services, gallery, chat, booking, and queue access. Owners can manage slugs such as store.afterme.my.id.'}
                    </p>
                  </div>
                  <ul className="space-y-3 text-sm text-slate-650 dark:text-[#C4C7C5] pt-4 border-t border-slate-100 dark:border-slate-800/60">
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" /> 
                      <span className="font-bold text-slate-700 dark:text-[#E3E3E3]">{locale === 'id' ? 'Subdomain / Slug Toko' : 'Store Slug / Subdomain'}</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" /> 
                      <span className="font-bold text-slate-700 dark:text-[#E3E3E3]">{locale === 'id' ? 'Dukung Tablet Stand Kiosk' : 'Supports Tablet Stand Kiosks'}</span>
                    </li>
                  </ul>
                </div>

                {/* Card 3: Analytics */}
                <div className="bg-white/60 dark:bg-[#1E1F20]/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-[32px] p-8 shadow-[0_8px_30px_rgba(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] hover:shadow-2xl hover:border-emerald-500/40 dark:hover:border-emerald-400/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between group cursor-pointer">
                  <div>
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-200/30 dark:border-emerald-800/20 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-300">
                      <Activity size={24} />
                    </div>
                    <h3 className="text-[20px] font-black text-slate-850 dark:text-white mb-3 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors duration-250">
                      {locale === 'id' ? 'Analitik & Pelaporan Cerdas' : 'Analytics & Smart Reporting'}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-[#C4C7C5] mb-6 leading-relaxed">
                      {locale === 'id'
                        ? 'Pantau riwayat antrean, pendapatan layanan, performa booking, aktivitas pelanggan, dan ekspor CSV untuk owner.'
                        : 'Track queue history, service revenue, booking performance, customer activity, and CSV exports for owners.'}
                    </p>
                  </div>
                  <ul className="space-y-3 text-sm text-slate-650 dark:text-[#C4C7C5] pt-4 border-t border-slate-100 dark:border-slate-800/60">
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" /> 
                      <span className="font-bold text-slate-700 dark:text-[#E3E3E3]">{locale === 'id' ? 'Ekspor Data Excel / CSV' : 'Excel / CSV Data Export'}</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <CheckCircle2 size={16} className="text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform shrink-0" /> 
                      <span className="font-bold text-slate-700 dark:text-[#E3E3E3]">{locale === 'id' ? 'Laporan Grafik Jam Padat' : 'Peak Hours Graph Reports'}</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Registration Form */}
              <div className="max-w-2xl mx-auto bg-white dark:bg-[#1E1F20] rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 md:p-12 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.08)] border border-gray-200/60 dark:border-[#444746]">
                <div className="text-center mb-8">
                  <h2 className="text-[28px] font-black tracking-tight text-black dark:text-white">
                    {locale === 'id' ? 'Daftarkan Toko Anda di AfterMe' : 'Register Your Store on AfterMe'}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-[#C4C7C5] mt-2">
                    {locale === 'id' 
                      ? 'Isi data awal toko, pilih paket, lalu lanjutkan ke dashboard owner untuk mengaktifkan antrean, booking, dan link toko publik.'
                      : 'Fill in your store draft, choose a plan, then continue to the owner dashboard to activate queues, bookings, and your public store link.'}
                  </p>
                </div>

                <AnimatePresence mode="wait">
                  {regSubmitted ? (
                    <motion.div 
                      key="success"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-center py-12 space-y-4"
                    >
                      <div className="w-16 h-16 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto text-3xl">
                        ✓
                      </div>
                      <h3 className="text-xl font-bold">
                        {locale === 'id' ? 'Pendaftaran Berhasil!' : 'Registration Successful!'}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-[#C4C7C5]">
                        {locale === 'id'
                          ? 'Sistem antrean Anda siap digunakan. Memuat dashboard bisnis...'
                          : 'Your queuing system is ready to use. Loading business dashboard...'}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.form 
                      key="form"
                      onSubmit={handleRegSubmit} 
                      className="space-y-6"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 dark:text-[#C4C7C5] mb-2 uppercase tracking-wide">
                            {locale === 'id' ? 'NAMA BISNIS / TOKO' : 'BUSINESS / STORE NAME'}
                          </label>
                          <input 
                            required
                            type="text" 
                            value={regForm.businessName}
                            onChange={e => setRegForm({...regForm, businessName: e.target.value})}
                            placeholder={locale === 'id' ? 'Contoh: Barbershop Senopati' : 'e.g. Senopati Barbershop'} 
                            className="w-full h-12 px-4 rounded-2xl border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#131314] text-sm focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-colors" 
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 dark:text-[#C4C7C5] mb-2 uppercase tracking-wide">
                            {locale === 'id' ? 'KATEGORI BIDANG' : 'BUSINESS CATEGORY'}
                          </label>
                          <select 
                            value={regForm.category}
                            onChange={e => setRegForm({...regForm, category: e.target.value})}
                            className="w-full h-12 px-4 rounded-2xl border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#131314] text-sm focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-colors"
                          >
                            <option value="Services (Salon, Barber, Jasa)">
                              {locale === 'id' ? 'Jasa (Salon, Barber, Jasa)' : 'Services (Salon, Barber, Services)'}
                            </option>
                            <option value="F&B (Kafe, Restoran, Tenant)">
                              {locale === 'id' ? 'F&B (Kafe, Restoran, Tenant)' : 'F&B (Cafe, Restaurant, Tenant)'}
                            </option>
                            <option value="Retail & Shopping">
                              {locale === 'id' ? 'Ritel & Belanja' : 'Retail & Shopping'}
                            </option>
                            <option value="Kesehatan (Klinik, Apotek)">
                              {locale === 'id' ? 'Kesehatan (Klinik, Apotek)' : 'Healthcare (Clinic, Pharmacy)'}
                            </option>
                            <option value="Fasilitas Umum / Kantor">
                              {locale === 'id' ? 'Fasilitas Umum / Kantor' : 'Public Facilities / Office'}
                            </option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 dark:text-[#C4C7C5] mb-2 uppercase tracking-wide">
                          {locale === 'id' ? 'ALAMAT LENGKAP OUTLET' : 'OUTLET FULL ADDRESS'}
                        </label>
                        <input 
                          required
                          type="text" 
                          value={regForm.address}
                          onChange={e => setRegForm({...regForm, address: e.target.value})}
                          placeholder={locale === 'id' ? 'Jl. Raya Boulevard Blok M No. 12, Sudirman' : 'e.g. Raya Boulevard Road Block M No. 12, Sudirman'} 
                          className="w-full h-12 px-4 rounded-2xl border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#131314] text-sm focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-colors" 
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-700 dark:text-[#C4C7C5] mb-2 uppercase tracking-wide">
                          {locale === 'id' ? 'DESKRIPSI SINGKAT USAHA' : 'SHORT BUSINESS DESCRIPTION'}
                        </label>
                        <textarea 
                          value={regForm.description}
                          onChange={e => setRegForm({...regForm, description: e.target.value})}
                          placeholder={locale === 'id' ? 'Jelaskan mengenai spesifikasi layanan atau fasilitas gerai Anda...' : 'Describe the service specifications or facilities of your outlet...'} 
                          className="w-full h-24 p-4 rounded-2xl border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#131314] text-sm focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-colors resize-none" 
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs font-bold text-gray-700 dark:text-[#C4C7C5] mb-2 uppercase tracking-wide">
                            {locale === 'id' ? 'NAMA PEMILIK / PIC' : 'OWNER / PIC NAME'}
                          </label>
                          <input 
                            required
                            type="text" 
                            value={regForm.ownerName}
                            onChange={e => setRegForm({...regForm, ownerName: e.target.value})}
                            placeholder={locale === 'id' ? 'Nama Lengkap Anda' : 'Your Full Name'} 
                            className="w-full h-12 px-4 rounded-2xl border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#131314] text-sm focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-colors" 
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-700 dark:text-[#C4C7C5] mb-2 uppercase tracking-wide">
                            {locale === 'id' ? 'NO. WHATSAPP PEMILIK' : 'OWNER\'S WHATSAPP NUMBER'}
                          </label>
                          <input 
                            required
                            type="tel" 
                            value={regForm.whatsapp}
                            onChange={e => setRegForm({...regForm, whatsapp: e.target.value})}
                            placeholder="08123456789" 
                            className="w-full h-12 px-4 rounded-2xl border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#131314] text-sm focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-colors" 
                          />
                        </div>
                      </div>

                      <button 
                        type="submit"
                        className="w-full py-4 mt-2 bg-[#0B1120] dark:bg-white text-white dark:text-black rounded-2xl font-bold text-[15px] hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-md flex items-center justify-center gap-2"
                      >
                        {locale === 'id' ? 'Daftar Sekarang & Akses Instan' : 'Register Now & Get Instant Access'}
                        <ArrowRight size={16} />
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>

              {/* FAQ Accordion Section */}
              <div className="max-w-3xl mx-auto">
                <h2 className="text-[24px] font-black tracking-tight mb-8 text-center text-black dark:text-white">
                  {locale === 'id' ? 'Pertanyaan yang Sering Diajukan' : 'Frequently Asked Questions'}
                </h2>
                <div className="space-y-4">
                  {[
                    {
                      q: locale === 'id' 
                        ? "Apakah setiap toko punya website publik sendiri?" 
                        : "Does every store get its own public website?",
                      a: locale === 'id'
                        ? "Ya. Setiap toko memiliki halaman publik berisi profil, layanan, galeri, booking, chat, dan antrean. Link toko bisa memakai slug seperti nama-toko.afterme.my.id."
                        : "Yes. Every merchant gets a public page with profile, services, gallery, booking, chat, and queue access. Store links can use slugs such as store-name.afterme.my.id."
                    },
                    {
                      q: locale === 'id'
                        ? "Apa bedanya paket gratis dan berbayar?"
                        : "What is the difference between free and paid plans?",
                      a: locale === 'id'
                        ? "Paket gratis dapat mulai memakai antrean dan link toko, tetapi edit slug dibatasi 2 kali. Paket Growth/Pro membuka fitur lebih lengkap seperti laporan, AI CS Studio, dan kustomisasi lanjutan."
                        : "The free plan can start using queues and public store links, but slug edits are limited to 2 times. Growth/Pro unlock richer features such as reports, AI CS Studio, and advanced customization."
                    },
                    {
                      q: locale === 'id'
                        ? "Apakah pembayaran paket owner diproses otomatis?"
                        : "Are owner plan payments processed automatically?",
                      a: locale === 'id'
                        ? "Rencana production memakai Midtrans Snap. Pembayaran, status transaksi, dan webhook diproses di backend agar server key tetap aman."
                        : "The production plan uses Midtrans Snap. Payments, transaction status, and webhooks are processed in the backend so the server key stays secure."
                    },
                    {
                      q: locale === 'id'
                        ? "Apakah perlu hosting cPanel untuk backend?"
                        : "Do I need cPanel hosting for the backend?",
                      a: locale === 'id'
                        ? "Jika memakai Azure App Service, tidak perlu hosting cPanel. Jika memakai cPanel, Anda harus menjalankan Node.js App agar API Express, Supabase auth, webhook, dan multitenant tetap berjalan."
                        : "If you use Azure App Service, cPanel hosting is not required. If you use cPanel, you must run a Node.js App so the Express API, Supabase auth, webhooks, and multitenancy keep working."
                    }
                  ].map((faq, idx) => (
                    <div 
                      key={idx} 
                      className="bg-white dark:bg-[#1E1F20] rounded-2xl border border-gray-200/60 dark:border-[#444746] overflow-hidden transition-all shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
                    >
                      <button 
                        onClick={() => toggleFaq(idx)}
                        className="w-full px-6 py-4 flex items-center justify-between text-left font-bold text-[15px] text-black dark:text-white"
                      >
                        <span className="flex items-center gap-3">
                          <span className="w-5 h-5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center text-[11px]">?</span>
                          {faq.q}
                        </span>
                        <ChevronDown 
                          size={18} 
                          className={`text-gray-400 transition-transform ${faqOpen[idx] ? 'rotate-180' : ''}`} 
                        />
                      </button>
                      
                      <AnimatePresence initial={false}>
                        {faqOpen[idx] && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <p className="px-14 pb-5 pt-1 text-sm text-gray-500 dark:text-[#C4C7C5] leading-relaxed">
                              {faq.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: KALKULATOR ROI */}
          {activeTab === 'roi' && (
            <motion.div 
              key="roi" 
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              <div className="bg-white dark:bg-[#1E1F20] rounded-[32px] p-8 md:p-12 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.06)] border border-gray-200/60 dark:border-[#444746] space-y-10">
                <div className="text-center max-w-2xl mx-auto space-y-3">
                  <div className="w-12 h-12 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto">
                    <Calculator size={24} />
                  </div>
                  <h2 className="text-[28px] font-black tracking-tight text-black dark:text-white">
                    {locale === 'id' ? 'ROI & Kalkulator Penghematan Operasional' : 'ROI & Operational Savings Calculator'}
                  </h2>
                  <p className="text-gray-500 dark:text-[#C4C7C5] text-sm">
                    {locale === 'id' 
                      ? 'Ukur bagaimana AfterMe SaaS mengoptimalkan keuangan dan efisiensi waktu outlet Anda.'
                      : 'Measure how AfterMe SaaS optimizes your outlet\'s finances and time efficiency.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 pt-4">
                  {/* Left Column: Sliders */}
                  <div className="space-y-8">
                    {/* Slider 1 */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="font-bold text-[14px] flex items-center gap-2 text-gray-700 dark:text-[#E3E3E3]">
                          <Users size={16} className="text-blue-600 dark:text-blue-400" />
                          {locale === 'id' ? 'Rata-rata Pelanggan / Hari' : 'Average Customers / Day'}
                        </label>
                        <span className="text-blue-600 dark:text-blue-400 font-extrabold text-[15px] bg-blue-50 dark:bg-blue-500/10 px-3 py-1 rounded-full">
                          {customersPerDay} {locale === 'id' ? 'pelanggan' : 'customers'}
                        </span>
                      </div>
                      <input 
                        type="range" 
                        min="10" 
                        max="500" 
                        value={customersPerDay} 
                        onChange={e => setCustomersPerDay(parseInt(e.target.value))} 
                        className="w-full accent-blue-600 dark:accent-blue-400 h-2 bg-gray-200 dark:bg-[#131314] rounded-lg cursor-pointer appearance-none" 
                      />
                      <div className="flex justify-between text-xs text-gray-400 font-bold px-1">
                        <span>10 pax</span>
                        <span>250 pax</span>
                        <span>500 pax</span>
                      </div>
                    </div>

                    {/* Slider 2 */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="font-bold text-[14px] flex items-center gap-2 text-gray-700 dark:text-[#E3E3E3]">
                          <Clock size={16} className="text-purple-600 dark:text-purple-400" />
                          {locale === 'id' ? 'Waktu Tunggu Rata-rata (Menit)' : 'Average Wait Time (Minutes)'}
                        </label>
                        <span className="text-purple-600 dark:text-purple-400 font-extrabold text-[15px] bg-purple-50 dark:bg-purple-500/10 px-3 py-1 rounded-full">
                          {avgWaitTime} {locale === 'id' ? 'menit' : 'minutes'}
                        </span>
                      </div>
                      <input 
                        type="range" 
                        min="5" 
                        max="120" 
                        value={avgWaitTime} 
                        onChange={e => setAvgWaitTime(parseInt(e.target.value))} 
                        className="w-full accent-purple-600 dark:accent-purple-400 h-2 bg-gray-200 dark:bg-[#131314] rounded-lg cursor-pointer appearance-none" 
                      />
                      <div className="flex justify-between text-xs text-gray-400 font-bold px-1">
                        <span>5 {locale === 'id' ? 'menit' : 'mins'}</span>
                        <span>60 {locale === 'id' ? 'menit' : 'mins'}</span>
                        <span>120 {locale === 'id' ? 'menit' : 'mins'}</span>
                      </div>
                    </div>

                    {/* Slider 3 */}
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="font-bold text-[14px] flex items-center gap-2 text-gray-700 dark:text-[#E3E3E3]">
                          <span className="text-green-600 dark:text-green-400 font-bold">$</span>
                          {locale === 'id' ? 'Gaji / Jam Kerja Staf Operasional' : 'Hourly Wage of Operational Staff'}
                        </label>
                        <span className="text-green-600 dark:text-green-400 font-extrabold text-[15px] bg-green-50 dark:bg-green-500/10 px-3 py-1 rounded-full">
                          {locale === 'id' ? `Rp ${staffSalary.toLocaleString('id-ID')}` : `IDR ${staffSalary.toLocaleString('en-US')}`}
                        </span>
                      </div>
                      <input 
                        type="range" 
                        min="15000" 
                        max="200000" 
                        step="1000"
                        value={staffSalary} 
                        onChange={e => setStaffSalary(parseInt(e.target.value))} 
                        className="w-full accent-green-600 dark:accent-green-400 h-2 bg-gray-200 dark:bg-[#131314] rounded-lg cursor-pointer appearance-none" 
                      />
                      <div className="flex justify-between text-xs text-gray-400 font-bold px-1">
                        <span>Rp 15.000</span>
                        <span>Rp 110.000</span>
                        <span>Rp 200.000</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Calculations */}
                  <div className="space-y-6">
                    {/* Big Result Card */}
                    <div className="bg-gradient-to-br from-[#0B1120] to-[#1E293B] text-white p-8 rounded-[24px] shadow-xl relative overflow-hidden">
                      <div className="absolute right-0 bottom-0 translate-y-12 translate-x-12 opacity-5 pointer-events-none">
                        <Activity size={240} />
                      </div>
                      <p className="text-[11px] font-extrabold text-blue-400 uppercase tracking-widest mb-2">
                        {locale === 'id' ? 'ESTIMASI PENGHEMATAN' : 'ESTIMATED SAVINGS'}
                      </p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-[36px] font-black text-green-400">
                          Rp {monthlySavings.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US')}
                        </span>
                        <span className="text-sm text-gray-400">/{locale === 'id' ? 'bln' : 'mo'}</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-4 leading-relaxed max-w-md">
                        {locale === 'id' 
                          ? 'Dihitung dari pengurangan waktu terbuang staf akibat no-show & kelancaran alur antrean fisik.'
                          : 'Calculated from reduced staff idle time due to no-shows & optimized physical queue flow.'}
                      </p>
                    </div>

                    {/* Smaller Metrics Row */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#1E1F20] p-5 rounded-[20px]">
                        <p className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
                          {locale === 'id' ? 'EFISIENSI STAF' : 'STAFF EFFICIENCY'}
                        </p>
                        <h4 className="text-[26px] font-black text-black dark:text-white">+28%</h4>
                        <p className="text-[11px] text-gray-500 leading-normal mt-1">
                          {locale === 'id' 
                            ? 'Jam sibuk terdistribusi merata sepanjang hari.' 
                            : 'Peak hours distributed evenly throughout the day.'}
                        </p>
                      </div>
                      <div className="border border-gray-200 dark:border-[#444746] bg-gray-50/50 dark:bg-[#1E1F20] p-5 rounded-[20px]">
                        <p className="text-[10px] font-extrabold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-1">
                          {locale === 'id' ? 'PELANGGAN DROP' : 'CUSTOMER DROP RATE'}
                        </p>
                        <h4 className="text-[26px] font-black text-black dark:text-white">-11%</h4>
                        <p className="text-[11px] text-gray-500 leading-normal mt-1">
                          {locale === 'id' 
                            ? 'Tingkat pembatalan / penolakan antre berkurang.' 
                            : 'Cancellation / queue abandonment rate reduced.'}
                        </p>
                      </div>
                    </div>

                    {/* Total saved hours container */}
                    <div className="bg-[#E6F4EA] dark:bg-green-950/20 border border-green-200 dark:border-green-950/30 p-5 rounded-[20px] flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-500 text-white rounded-full flex items-center justify-center shrink-0 text-xl font-bold">
                        ⏱
                      </div>
                      <div>
                        <p className="text-xs font-bold text-green-700 dark:text-green-400 uppercase tracking-wider">
                          {locale === 'id' ? 'Total Waktu Klien Dihemat' : 'Total Client Time Saved'}
                        </p>
                        <h4 className="text-[18px] font-black text-green-800 dark:text-green-300 mt-0.5">
                          {savedHoursPerMonth} {locale === 'id' ? 'Jam Terakumulasi' : 'Hours Accumulated'} <span className="text-xs font-medium">/{locale === 'id' ? 'bln' : 'mo'}</span>
                        </h4>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 3: HARGA PAKET */}
          {activeTab === 'harga' && (
            <motion.div 
              key="harga" 
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-12"
            >
              <div className="text-center max-w-2xl mx-auto space-y-3">
                <h2 className="text-[28px] sm:text-[36px] font-black tracking-tight text-black dark:text-white">
                  {locale === 'id' ? 'Paket UMKM AfterMe' : 'AfterMe SMB Plans'}
                </h2>
                <p className="text-sm text-slate-500 dark:text-[#C4C7C5] font-medium leading-relaxed">
                  {locale === 'id'
                    ? 'Harga dan fitur ini mengikuti pilihan paket di dashboard owner, agar alur dari marketing sampai pendaftaran toko tetap konsisten.'
                    : 'These prices and features match the owner dashboard plan selection, keeping the marketing and store registration flow consistent.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-stretch pt-4">
                {businessPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className={`relative bg-white/60 dark:bg-[#1E1F20]/60 backdrop-blur-xl text-slate-800 dark:text-white rounded-[32px] p-8 border flex flex-col justify-between shadow-[0_8px_30px_rgba(0,0,0,0.02)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.2)] hover:shadow-2xl hover:scale-[1.03] transition-all duration-300 group overflow-hidden ${
                      plan.recommended
                        ? 'border-blue-400/80 dark:border-[#A8C7FA]'
                        : 'border-slate-200/85 dark:border-slate-800/80 hover:border-blue-500/50 dark:hover:border-blue-400/50'
                    }`}
                  >
                    <div>
                      {plan.recommended && (
                        <span className="inline-flex mb-4 rounded-full bg-blue-50 dark:bg-blue-500/10 px-3 py-1 text-[10px] font-black text-blue-600 dark:text-[#A8C7FA] uppercase tracking-wider">
                          {locale === 'id' ? 'Rekomendasi' : 'Recommended'}
                        </span>
                      )}
                      <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
                        {locale === 'id' ? 'PAKET UMKM' : 'SMB PLAN'}
                      </p>
                      <h3 className="text-[24px] font-black text-slate-900 dark:text-white mb-4">{plan.name}</h3>
                      <div className="mb-6">
                        <span className="text-[36px] font-black tracking-tight text-slate-950 dark:text-white">{plan.price}</span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-[#C4C7C5] mb-8 leading-relaxed">{plan.desc}</p>
                      <ul className="space-y-4 border-t border-slate-100 dark:border-slate-800/60 pt-6 mb-8 text-sm text-slate-650 dark:text-[#C4C7C5]">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-center gap-3">
                            <CheckCircle2 size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
                            <span className="font-semibold">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      onClick={() => handleOpenStoreFlow(plan.id)}
                      className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-extrabold rounded-2xl hover:bg-blue-600 dark:hover:bg-blue-500 hover:text-white dark:hover:text-white transition-all duration-200 shadow-md text-sm cursor-pointer active:scale-95"
                    >
                      {locale === 'id' ? 'Pilih Paket Ini' : 'Select this plan'}
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* TAB 4: LIVE DEMO SANDBOX */}
          {activeTab === 'sandbox' && (
            <motion.div 
              key="sandbox" 
              initial={{ opacity: 0, y: 15 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                
                {/* Left side: Staf Operator Panel */}
                <div className="bg-white/60 dark:bg-[#1E1F20]/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-[32px] p-6 text-slate-800 dark:text-[#E3E3E3] shadow-xl flex flex-col justify-between transition-all duration-300 min-h-[460px]">
                  <div>
                    {/* Header bar */}
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                        <Store size={18} className="text-blue-600 dark:text-blue-400" />
                        <span>AfterMe Operator Sandbox</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-2.5 py-0.5 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-full text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                        <span>Live Simulator</span>
                      </div>
                    </div>

                    {/* Stats Counter Boxes */}
                    <div className="grid grid-cols-3 gap-3.5 mb-6">
                      <div className="bg-slate-50/80 dark:bg-[#131314]/50 backdrop-blur-md rounded-2xl p-4 text-center border border-slate-200/60 dark:border-[#3C4043]/30 shadow-sm transition-all duration-300">
                        <h4 className="text-[26px] font-black text-yellow-600 dark:text-yellow-400 leading-tight">{currentTicket}</h4>
                        <p className="text-[9px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mt-1">
                          {locale === 'id' ? 'SEDANG DIPANGGIL' : 'NOW CALLING'}
                        </p>
                      </div>
                      <div className="bg-slate-50/80 dark:bg-[#131314]/50 backdrop-blur-md rounded-2xl p-4 text-center border border-slate-200/60 dark:border-[#3C4043]/30 shadow-sm transition-all duration-300">
                        <h4 className="text-[26px] font-black text-blue-600 dark:text-blue-400 leading-tight">{waitingQueue.length}</h4>
                        <p className="text-[9px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mt-1">
                          {locale === 'id' ? 'SISA MENUNGGU' : 'REMAINING WAITING'}
                        </p>
                      </div>
                      <div className="bg-slate-50/80 dark:bg-[#131314]/50 backdrop-blur-md rounded-2xl p-4 text-center border border-slate-200/60 dark:border-[#3C4043]/30 shadow-sm transition-all duration-300">
                        <h4 className="text-[26px] font-black text-emerald-600 dark:text-emerald-400 leading-tight">~{waitingQueue.length * 5} m</h4>
                        <p className="text-[9px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mt-1">
                          {locale === 'id' ? 'ESTIMASI TOTAL' : 'EST. TOTAL TIME'}
                        </p>
                      </div>
                    </div>

                    {/* Call Next & Add buttons */}
                    <div className="flex flex-col sm:flex-row gap-4 mb-6">
                      <button 
                        onClick={handleCallNext}
                        disabled={calling || waitingQueue.length === 0}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all text-sm shadow-md cursor-pointer"
                      >
                        {calling ? (
                          <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Volume2 size={16} />
                        )}
                        <span>{locale === 'id' ? 'Panggil Antrean (Next)' : 'Call Queue (Next)'}</span>
                      </button>
                      <button 
                        onClick={handleAddVirtualPax}
                        className="flex-1 bg-slate-100 dark:bg-[#2C2D30] hover:bg-slate-200 dark:hover:bg-[#3C3D40] border border-slate-200/80 dark:border-slate-800/80 text-slate-800 dark:text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all text-sm shadow-sm cursor-pointer"
                      >
                        <Plus size={16} />
                        <span>{locale === 'id' ? 'Tambah Virtual Pax' : 'Add Virtual Pax'}</span>
                      </button>
                    </div>

                    {/* Dynamic Real-time Queue list */}
                    <div className="space-y-3.5">
                      <p className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        {locale === 'id' ? '👤 DAFTAR ANTREAN OPERATOR (REAL-TIME QUEUE)' : '👤 OPERATOR QUEUE LIST (REAL-TIME QUEUE)'}
                      </p>
                      <AnimatePresence mode="popLayout">
                        {waitingQueue.length === 0 ? (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="bg-slate-100/40 dark:bg-[#1E2022]/20 border border-slate-200/50 dark:border-[#3C4043]/30 text-slate-500 dark:text-gray-400 text-center py-8 rounded-xl text-sm font-semibold"
                          >
                            {locale === 'id' ? 'Semua antrean selesai dilayani!' : 'All queues have been served!'}
                          </motion.div>
                        ) : (
                          waitingQueue.map((item, idx) => (
                            <motion.div 
                              key={item.id}
                              layout
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 20 }}
                              transition={{ duration: 0.2 }}
                              className="flex justify-between items-center p-3.5 bg-slate-50/80 dark:bg-[#1A1B1E]/60 border border-slate-200/60 dark:border-slate-800/60 backdrop-blur-sm rounded-xl transition-all"
                            >
                              <div className="flex items-center gap-3">
                                <div className="bg-slate-200 dark:bg-[#2C2D30] text-xs font-black px-2.5 py-1 rounded text-slate-700 dark:text-[#E3E3E3] tracking-wide">
                                  QA-{parseInt(currentTicket.split('-')[1]) + 1 + idx}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-850 dark:text-white leading-tight">{item.name}</p>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    {getLocalizedType(item.type)} • {locale === 'id' ? 'Bergabung' : 'Joined'} {getLocalizedTime(item.time)}
                                  </p>
                                </div>
                              </div>
                              <span className="text-[10px] font-bold text-yellow-600 dark:text-yellow-400 border border-yellow-500/30 bg-yellow-500/10 px-2.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                                {locale === 'id' ? 'Menunggu' : 'Waiting'}
                              </span>
                            </motion.div>
                          ))
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </div>

                {/* Right side: TV Lounge Monitor Display */}
                <div className="bg-white/60 dark:bg-[#1E1F20]/60 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 rounded-[32px] p-6 flex flex-col justify-between shadow-xl min-h-[460px] transition-all duration-300">
                  <div>
                    <p className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-4">
                      {locale === 'id' ? 'Tampilan Monitor Ruang Tunggu Klien (Simulasi)' : 'Simulated Client Lounge Monitor Display'}
                    </p>

                    <div className="relative border-4 border-slate-700 dark:border-slate-800 rounded-3xl bg-gradient-to-br from-[#090D1A] to-[#121829] overflow-hidden shadow-2xl flex flex-col p-5 min-h-[250px] text-white transition-all duration-300">
                      {/* Glossy reflection effect */}
                      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent pointer-events-none" />

                      {/* Header bar inside TV Screen */}
                      <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-3 z-10">
                        <div className="flex items-center gap-1.5">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                          </span>
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-slate-400">
                            {locale === 'id' ? 'LAYAR MONITOR RUANG TUNGGU' : 'ACTIVE QUEUE TV MONITOR'}
                          </span>
                        </div>
                        <span className="text-[9px] font-extrabold text-slate-400 tracking-wider">
                          19:57:00
                        </span>
                      </div>

                      {/* Main Display Area */}
                      <div className="flex-1 flex flex-col items-center justify-center py-2 z-10">
                        <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.25em] mb-1">
                          {locale === 'id' ? 'NOMOR ANTREAN DIPANGGIL' : 'CURRENTLY SERVING'}
                        </p>
                        
                        <AnimatePresence mode="wait">
                          <motion.h2 
                            key={currentTicket}
                            initial={{ opacity: 0, scale: 0.9, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 1.1, y: -10 }}
                            className="text-[64px] sm:text-[76px] font-black text-emerald-400 leading-none tracking-tight py-1 drop-shadow-[0_0_15px_rgba(52,211,153,0.3)]"
                          >
                            {currentTicket}
                          </motion.h2>
                        </AnimatePresence>

                        <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-300 bg-white/10 py-1 px-3 rounded-full mt-2">
                          <Volume2 size={12} className="text-emerald-400 shrink-0" />
                          <span className="font-semibold uppercase tracking-wider">
                            {locale === 'id' 
                              ? 'Silakan Menuju ke Loket Layanan' 
                              : 'Please Proceed to Service Counter'}
                          </span>
                        </div>
                      </div>

                      {/* Footer: Next in Line inside TV Screen */}
                      <div className="mt-3 border-t border-white/5 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 z-10">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0">
                          {locale === 'id' ? 'Antrean Selanjutnya:' : 'Next in Line:'}
                        </span>
                        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                          {waitingQueue.length === 0 ? (
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                              {locale === 'id' ? 'Selesai Semua' : 'All Served'}
                            </span>
                          ) : (
                            waitingQueue.slice(0, 3).map((item, idx) => (
                              <span 
                                key={item.id}
                                className="px-2.5 py-0.5 bg-white/10 border border-white/10 rounded-md font-extrabold text-[9px] tracking-wider text-slate-200"
                              >
                                QA-{parseInt(currentTicket.split('-')[1]) + 1 + idx}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Recent Called History Logs */}
                    <div className="mt-6">
                      <p className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                        {locale === 'id' ? 'RIWAYAT LAYANAN TERBARU (RECENT CALLS):' : 'RECENT SERVICE HISTORY (RECENT CALLS):'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {callHistory.length === 0 ? (
                          <div className="w-full text-center border border-dashed border-slate-200 dark:border-slate-800 p-4 text-xs font-bold text-slate-400 rounded-xl bg-slate-50/50 dark:bg-[#131314]/30">
                            {locale === 'id' ? 'Belum ada riwayat pemanggilan tiket.' : 'No ticket calling history yet.'}
                          </div>
                        ) : (
                          callHistory.map((hist, index) => (
                            <div 
                              key={index}
                              className="px-4 py-2 border border-slate-200 dark:border-slate-850 rounded-xl text-xs font-extrabold text-slate-700 dark:text-[#E3E3E3] flex items-center gap-2 bg-slate-50/60 dark:bg-[#131314] shadow-sm transition-all"
                            >
                              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                              <span>
                                {locale === 'id' ? `Antrean ${hist} Selesai Dipanggil` : `Queue ${hist} Successfully Called`}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Operational Hint Tip */}
                  <div className="mt-6 p-4 bg-blue-50/80 dark:bg-blue-500/10 rounded-2xl border border-blue-100/80 dark:border-blue-500/20 text-[12.5px] leading-relaxed text-blue-800 dark:text-blue-300 backdrop-blur-sm shadow-sm">
                    <strong>Tips:</strong> {locale === 'id' 
                      ? 'Ini adalah simulasi dasbor digital counter milik pebisnis SaaS. AfterMe memisahkan dasbor pemanggil staf (kiri) dengan layar monitor TV ruang tunggu pelanggan (kanan) secara sinkron jarak jauh.' 
                      : 'This is a simulation of a SaaS merchant\'s digital counter dashboard. AfterMe separates the staff caller dashboard (left) and the client lounge TV monitor display (right) synchronously and remotely.'}
                  </div>
                </div>

              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </section>

      {/* Modern Detailed Footer */}
      <footer className="border-t border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-[#131314] pt-16 pb-8 transition-colors duration-300 z-10 relative">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-8 pb-12">
          {/* Col 1: Brand Info */}
          <div className="md:col-span-4 space-y-6 text-left">
            <div className="flex items-center gap-1.5 text-slate-900 dark:text-white select-none">
              <span className="font-black text-[20px] tracking-tight">AfterMe</span>
              <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-[0_0_8px_rgba(59,130,246,0.5)] self-end mb-1.5" />
            </div>
            <p className="text-sm text-slate-500 dark:text-[#C4C7C5] leading-relaxed max-w-sm">
              {locale === 'id'
                ? 'Platform antrean, booking, website toko publik, dan dashboard owner untuk UMKM modern.'
                : 'A queue, booking, public store website, and owner dashboard platform for modern merchants.'}
            </p>
            <div className="flex items-center gap-3">
              <a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#EBF0FF] dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center hover:bg-[#D9E2FF] dark:hover:bg-blue-900/40 transition-colors shadow-sm cursor-pointer"
                title="Instagram"
              >
                <Instagram size={16} />
              </a>
              <a 
                href="https://wa.me" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#EBF0FF] dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 flex items-center justify-center hover:bg-[#D9E2FF] dark:hover:bg-blue-900/40 transition-colors shadow-sm cursor-pointer"
                title="WhatsApp"
              >
                <MessageCircle size={16} />
              </a>
            </div>
          </div>

          {/* Col 2: Menu Layanan */}
          <div className="md:col-span-2 space-y-4 text-left">
            <h4 className="font-bold text-[14px] text-slate-900 dark:text-white uppercase tracking-wider">
              {locale === 'id' ? 'Menu Layanan' : 'Services Menu'}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-500 dark:text-[#C4C7C5]">
              <li>
                <a 
                  href="#beranda" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    if (onSetView) onSetView('saas'); 
                    else window.scrollTo({ top: 0, behavior: 'smooth' }); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Beranda' : 'Home'}
                </a>
              </li>
              <li>
                <a 
                  href="#fasilitas" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('home'); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Fasilitas' : 'Facilities'}
                </a>
              </li>
              <li>
                <a 
                  href="#cari" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('search'); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Cari Merchant' : 'Search Merchant'}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Aktivitas Anda */}
          <div className="md:col-span-2 space-y-4 text-left">
            <h4 className="font-bold text-[14px] text-slate-900 dark:text-white uppercase tracking-wider">
              {locale === 'id' ? 'Aktivitas Anda' : 'Your Activity'}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-500 dark:text-[#C4C7C5]">
              <li>
                <a 
                  href="#antrian" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('queue', true); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Antrian Aktif' : 'Active Queue'}
                </a>
              </li>
              <li>
                <a 
                  href="#pesan" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('messages', true); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Pesan & Chat' : 'Messages & Chat'}
                </a>
              </li>
              <li>
                <a 
                  href="#riwayat" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('history', true); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Riwayat Kunjungan' : 'Visit History'}
                </a>
              </li>
              <li>
                <a 
                  href="#favorit" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('favorites', true); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Favorit Saya' : 'My Favorites'}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Akun & Bantuan */}
          <div className="md:col-span-2 space-y-4 text-left">
            <h4 className="font-bold text-[14px] text-slate-900 dark:text-white uppercase tracking-wider">
              {locale === 'id' ? 'Akun & Bantuan' : 'Account & Support'}
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-500 dark:text-[#C4C7C5]">
              <li>
                <a 
                  href="#profil" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('profile', true); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Profil Pengguna' : 'User Profile'}
                </a>
              </li>
              <li>
                <a 
                  href="#owner" 
                  onClick={(e) => { 
                    e.preventDefault(); 
                    handleNav('owner', true); 
                  }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Dasbor Pemilik' : 'Owner Dashboard'}
                </a>
              </li>
              <li>
                <a 
                  href="#terms" 
                  onClick={(e) => { e.preventDefault(); }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Syarat & Ketentuan' : 'Terms & Conditions'}
                </a>
              </li>
              <li>
                <a 
                  href="#privacy" 
                  onClick={(e) => { e.preventDefault(); }} 
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {locale === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy'}
                </a>
              </li>
            </ul>
          </div>

          {/* Col 5: Tetap Terupdate */}
          <div className="md:col-span-2 space-y-4 text-left">
            <h4 className="font-bold text-[14px] text-slate-900 dark:text-white uppercase tracking-wider">
              {locale === 'id' ? 'Tetap Terupdate' : 'Stay Updated'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-[#C4C7C5] leading-normal">
              {locale === 'id' ? 'Dapatkan berita terbaru tentang optimasi waktu.' : 'Get the latest news on time optimization.'}
            </p>
            <form onSubmit={(e) => e.preventDefault()} className="space-y-2">
              <input 
                type="email" 
                placeholder={locale === 'id' ? 'Email Anda' : 'Your Email'} 
                className="w-full h-11 px-4 text-xs rounded-xl border border-slate-200 dark:border-[#444746] bg-slate-50 dark:bg-[#1E1F20] text-slate-900 dark:text-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20"
              />
              <button 
                type="submit" 
                className="w-full h-10 bg-black dark:bg-white text-white dark:text-black rounded-xl text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors shadow-sm cursor-pointer"
              >
                {locale === 'id' ? 'Berlangganan' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-slate-200/60 dark:border-[#444746] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-slate-400 dark:text-slate-500">
          <p>
            {locale === 'id' 
              ? '© 2026 AfterMe. Seluruh hak cipta dilindungi.' 
              : '© 2026 AfterMe. All rights reserved.'}
          </p>
          <div 
            onClick={() => setLocale(locale === 'id' ? 'en' : 'id')}
            className="flex items-center gap-1.5 cursor-pointer hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <Globe size={13} />
            <span>{locale === 'id' ? 'Indonesia (ID)' : 'English (EN)'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
