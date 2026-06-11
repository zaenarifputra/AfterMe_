import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Settings, Shield, Bell, HelpCircle, LogOut, ChevronRight, ChevronLeft, 
  Moon, Globe, Key, MapPin, Eye, EyeOff, Phone, Mail, CheckCircle2, 
  AlertCircle, Loader2, User, Building2, Ticket, Clock, Heart 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useI18n } from '../lib/useI18n';
import { cn } from '../lib/utils';

type ProfileView = 'main' | 'notifications' | 'privacy' | 'help' | 'settings';

export function ProfilePage({ onSwitchToOwner }: { onSwitchToOwner: () => void }) {
  const { 
    user, logoutUser, setLocale, changePassword, theme, setTheme, userPreferences, updateUserPreferences,
    userQueues = [], appointments = [], favorites = [], businesses = []
  } = useApp();
  const { t, tr, locale } = useI18n();
  const hasBusiness = businesses.some(b => b.ownerId === user?.id);
  const [view, setView] = useState<ProfileView>('main');

  const [showPasswordEditor, setShowPasswordEditor] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswordText, setShowPasswordText] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [locationMessage, setLocationMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [notificationMessage, setNotificationMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emailMessage, setEmailMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emailTesting, setEmailTesting] = useState(false);

  if (!user) return null;

  const passwordScore = [
    newPassword.length >= 8,
    /[A-Z]/.test(newPassword),
    /[0-9]/.test(newPassword),
    /[^A-Za-z0-9]/.test(newPassword),
  ].filter(Boolean).length;
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordValid = currentPassword.length > 0 && newPassword.length >= 8 && passwordsMatch;
  const passwordStrengthLabel = passwordScore >= 4
    ? tr('profile.passwordStrong')
    : passwordScore >= 2
      ? tr('profile.passwordGood')
      : tr('profile.passwordWeak');
  const passwordStrengthColor = passwordScore >= 4
    ? 'bg-green-500'
    : passwordScore >= 2
      ? 'bg-blue-500'
      : 'bg-red-500';
  const { pushEnabled, emailEnabled, locationEnabled, publicProfile } = userPreferences;

  const menuItems: { icon: any, label: string, color: string, id: ProfileView }[] = [
    { icon: User,        label: tr('profile.overviewAccount'),    color: 'text-blue-500 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10', id: 'main' },
    { icon: Bell,        label: tr('profile.notifications'), color: 'text-orange-500 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10', id: 'notifications' },
    { icon: Shield,      label: tr('profile.privacy'),       color: 'text-purple-500 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10', id: 'privacy' },
    { icon: Settings,    label: tr('profile.settings'),      color: 'text-yellow-500 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-500/10', id: 'settings' },
    { icon: HelpCircle,  label: tr('profile.help'),          color: 'text-green-500 dark:text-green-400 bg-green-50 dark:bg-green-500/10', id: 'help' },
  ];

  const Toggle = ({ active, onClick }: { active: boolean, onClick: () => void }) => (
    <button 
      onClick={onClick} 
      className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-300 cursor-pointer relative shrink-0 ${
        active ? 'bg-blue-600 dark:bg-[#A8C7FA]' : 'bg-slate-200 dark:bg-[#444746]'
      }`}
    >
      <div 
        className={`w-5 h-5 rounded-full bg-white dark:bg-[#131314] shadow-sm transition-transform duration-300 transform ${
          active ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  const resetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowPasswordText(false);
    setPasswordMessage(null);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordValid || passwordSaving) return;

    setPasswordSaving(true);
    setPasswordMessage(null);
    const result = await changePassword(currentPassword, newPassword);
    setPasswordSaving(false);

    if (result.error) {
      setPasswordMessage({ type: 'error', text: result.error || tr('profile.passwordUpdateFailed') });
      return;
    }

    setPasswordMessage({ type: 'success', text: tr('profile.passwordSaved') });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleLocationToggle = () => {
    setLocationMessage(null);

    if (locationEnabled) {
      void updateUserPreferences({ locationEnabled: false });
      setLocationMessage({
        type: 'success',
        text: locale === 'id' ? 'Akses lokasi dinonaktifkan.' : 'Location access disabled.',
      });
      return;
    }

    if (!navigator.geolocation) {
      setLocationMessage({
        type: 'error',
        text: locale === 'id'
          ? 'Browser ini belum mendukung akses lokasi.'
          : 'This browser does not support location access.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      () => {
        void updateUserPreferences({ locationEnabled: true });
        setLocationMessage({
          type: 'success',
          text: locale === 'id'
            ? 'Akses lokasi aktif. AfterMe bisa membantu menemukan tempat sekitar Anda.'
            : 'Location access enabled. AfterMe can help find nearby places.',
        });
      },
      (error) => {
        const denied = error.code === error.PERMISSION_DENIED;
        void updateUserPreferences({ locationEnabled: false });
        setLocationMessage({
          type: 'error',
          text: denied
            ? (locale === 'id'
                ? 'Izin lokasi ditolak. Aktifkan izin lokasi dari pengaturan browser untuk memakai fitur ini.'
                : 'Location permission was denied. Enable location permission in browser settings to use this feature.')
            : (locale === 'id'
                ? 'Lokasi belum bisa dibaca. Coba lagi beberapa saat lagi.'
                : 'Location could not be read. Please try again later.'),
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handlePushToggle = async () => {
    setNotificationMessage(null);

    if (pushEnabled) {
      await updateUserPreferences({ pushEnabled: false });
      setNotificationMessage({
        type: 'success',
        text: locale === 'id' ? 'Notifikasi push dinonaktifkan.' : 'Push notifications disabled.',
      });
      return;
    }

    if (!('Notification' in window)) {
      await updateUserPreferences({ pushEnabled: false });
      setNotificationMessage({
        type: 'error',
        text: locale === 'id'
          ? 'Browser ini belum mendukung notifikasi push.'
          : 'This browser does not support push notifications.',
      });
      return;
    }

    if (Notification.permission === 'granted') {
      await updateUserPreferences({ pushEnabled: true });
      setNotificationMessage({
        type: 'success',
        text: locale === 'id'
          ? 'Notifikasi push aktif.'
          : 'Push notifications enabled.',
      });
      return;
    }

    if (Notification.permission === 'denied') {
      await updateUserPreferences({ pushEnabled: false });
      setNotificationMessage({
        type: 'error',
        text: locale === 'id'
          ? 'Izin notifikasi diblokir. Aktifkan izin notifikasi dari pengaturan browser.'
          : 'Notification permission is blocked. Enable notifications in browser settings.',
      });
      return;
    }

    const permission = await Notification.requestPermission();
    const allowed = permission === 'granted';
    await updateUserPreferences({ pushEnabled: allowed });
    setNotificationMessage({
      type: allowed ? 'success' : 'error',
      text: allowed
        ? (locale === 'id' ? 'Notifikasi push aktif.' : 'Push notifications enabled.')
        : (locale === 'id'
            ? 'Izin notifikasi belum diberikan. Fitur notifikasi push tetap nonaktif.'
            : 'Notification permission was not granted. Push notifications remain disabled.'),
    });
  };

  const handleEmailToggle = async () => {
    setEmailMessage(null);

    if (!user.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
      await updateUserPreferences({ emailEnabled: false });
      setEmailMessage({
        type: 'error',
        text: locale === 'id'
          ? 'Email akun belum valid, jadi notifikasi email belum bisa diaktifkan.'
          : 'Your account email is not valid, so email notifications cannot be enabled.',
      });
      return;
    }

    const next = !emailEnabled;
    await updateUserPreferences({ emailEnabled: next });
    setEmailMessage({
      type: 'success',
      text: next
        ? (locale === 'id'
            ? `Notifikasi email aktif untuk ${user.email}.`
            : `Email notifications enabled for ${user.email}.`)
        : (locale === 'id' ? 'Notifikasi email dinonaktifkan.' : 'Email notifications disabled.'),
    });
  };

  const handleEmailTest = async () => {
    if (!emailEnabled || emailTesting) return;
    setEmailTesting(true);
    setEmailMessage(null);
    try {
      const res = await fetch('/api/notifications/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json().catch(() => ({}));
      setEmailMessage({
        type: res.ok ? 'success' : 'error',
        text: data.message || data.error || (locale === 'id'
          ? 'Status notifikasi email berhasil diperiksa.'
          : 'Email notification status checked.'),
      });
    } catch {
      setEmailMessage({
        type: 'error',
        text: locale === 'id'
          ? 'Tidak bisa memeriksa notifikasi email saat ini.'
          : 'Unable to check email notification right now.',
      });
    } finally {
      setEmailTesting(false);
    }
  };

  const openWhatsAppSupport = () => {
    const text = encodeURIComponent('Halo AfterMe, saya butuh bantuan terkait akun/aplikasi.');
    window.open(`https://wa.me/628156560071?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const openEmailSupport = () => {
    const subject = encodeURIComponent('Bantuan AfterMe');
    const body = encodeURIComponent('Halo AfterMe,\n\nSaya butuh bantuan terkait akun/aplikasi.\n\nDetail kendala:\n');
    window.location.href = `mailto:zaenarifputraainurdin@gmail.com?subject=${subject}&body=${body}`;
  };

  const activeQueuesCount = userQueues.filter(q => q.status === 'waiting' || q.status === 'calling').length;
  const bookedApptsCount = appointments.filter(a => a.status === 'booked').length;
  const favsCount = favorites.length;

  return (
    <div className="w-full text-slate-800 dark:text-[#E3E3E3]">
      <div className="flex flex-col md:flex-row gap-8 items-start w-full relative">
        
        {/* SIDEBAR (Left Column) */}
        <div className={cn(
          "w-full md:w-[280px] shrink-0 space-y-6 md:block", 
          view !== 'main' ? "hidden" : "block"
        )}>
          {/* Profile Card */}
          <div className="bg-white dark:bg-[#1E1F20] border border-gray-200 dark:border-[#444746] rounded-3xl p-6 text-center shadow-sm">
            <div className="w-20 h-20 bg-[#A8C7FA] text-[#131314] rounded-full flex items-center justify-center mx-auto text-[28px] font-black border-4 border-slate-100 dark:border-[#282A2C] mb-4 shadow-sm select-none">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-[20px] font-black text-slate-900 dark:text-white truncate">{user.name}</h2>
            <p className="text-sm text-slate-500 dark:text-[#C4C7C5] truncate mt-0.5">{user.email}</p>
          </div>

          {/* Sidebar Menu Items */}
          <div className="bg-white dark:bg-[#1E1F20] border border-gray-200 dark:border-[#444746] rounded-3xl p-3.5 space-y-1.5 shadow-sm">
            {menuItems.map((item) => {
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer text-left",
                    isActive 
                      ? "bg-black text-white dark:bg-[#A8C7FA] dark:text-[#131314] font-black shadow-sm"
                      : "hover:bg-slate-50 dark:hover:bg-[#282A2C] text-slate-700 dark:text-[#E3E3E3]"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "p-2 rounded-xl transition-colors",
                      isActive ? "bg-white/10 dark:bg-black/10" : item.color
                    )}>
                      <item.icon size={18} />
                    </div>
                    <span className="text-[14px] font-bold">{item.label}</span>
                  </div>
                  <ChevronRight size={16} className={cn("opacity-60", isActive && "rotate-90 md:rotate-0")} />
                </button>
              );
            })}

            <button
              onClick={onSwitchToOwner}
              className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-blue-50 dark:hover:bg-blue-950/20 text-blue-600 dark:text-blue-400 transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-500/10">
                  <Building2 size={18} />
                </div>
                <span className="text-[14px] font-bold">{hasBusiness ? (locale === 'id' ? 'Dasbor Owner' : 'Owner Dashboard') : (locale === 'id' ? 'Buka Toko / Paket UMKM' : 'Open Store / SMB Plans')}</span>
              </div>
              <ChevronRight size={16} className="opacity-60" />
            </button>

            {/* Logout Button */}
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 dark:text-red-400 transition-all cursor-pointer text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-red-50 dark:bg-red-500/10">
                  <LogOut size={18} />
                </div>
                <span className="text-[14px] font-bold">{tr('profile.logout')}</span>
              </div>
              <ChevronRight size={16} className="opacity-60" />
            </button>
          </div>
        </div>

        {/* CONTENT AREA (Right Column) */}
        <div className={cn(
          "flex-1 w-full bg-white dark:bg-[#1E1F20] border border-gray-200 dark:border-[#444746] rounded-3xl p-6 sm:p-8 min-h-[500px] shadow-sm md:block",
          view === 'main' ? "hidden" : "block"
        )}>
          {/* Back button (Mobile only) */}
          {view !== 'main' && (
            <button 
              onClick={() => setView('main')}
              className="md:hidden flex items-center gap-1.5 text-blue-600 dark:text-[#A8C7FA] hover:underline font-bold text-sm mb-6 cursor-pointer"
            >
              <ChevronLeft size={18} />
              {tr('profile.backToMenu')}
            </button>
          )}

          <AnimatePresence mode="wait">
            {/* 1. MAIN OVERVIEW PANEL */}
            {view === 'main' && (
              <motion.div
                key="main-overview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-[26px] font-black tracking-tight text-slate-900 dark:text-white mb-1.5">{tr('profile.overviewAccount')}</h1>
                  <p className="text-sm text-slate-500 dark:text-[#C4C7C5] font-medium">{tr('profile.overviewDesc')}</p>
                </div>

                {/* Metrics Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="bg-slate-50 dark:bg-[#131314]/40 border border-slate-100 dark:border-[#444746]/50 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Clock size={22} />
                    </div>
                    <div>
                      <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">{activeQueuesCount}</p>
                      <p className="text-xs text-slate-500 dark:text-[#C4C7C5] font-bold mt-1 uppercase tracking-wider">{tr('profile.activeQueuesLabel')}</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-[#131314]/40 border border-slate-100 dark:border-[#444746]/50 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Ticket size={22} />
                    </div>
                    <div>
                      <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">{bookedApptsCount}</p>
                      <p className="text-xs text-slate-500 dark:text-[#C4C7C5] font-bold mt-1 uppercase tracking-wider">{tr('profile.appointmentsLabel')}</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-[#131314]/40 border border-slate-100 dark:border-[#444746]/50 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                      <Heart size={22} />
                    </div>
                    <div>
                      <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">{favsCount}</p>
                      <p className="text-xs text-slate-500 dark:text-[#C4C7C5] font-bold mt-1 uppercase tracking-wider">{tr('profile.favMerchantLabel')}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#1E1F20] text-blue-600 dark:text-[#A8C7FA] flex items-center justify-center shrink-0 shadow-sm">
                      <Building2 size={22} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-black text-slate-900 dark:text-white">
                        {hasBusiness ? (locale === 'id' ? 'Kelola Toko Anda' : 'Manage Your Store') : (locale === 'id' ? 'Buka Toko di AfterMe' : 'Open a Store on AfterMe')}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-[#C4C7C5] font-medium mt-1 max-w-xl">
                        {hasBusiness
                          ? (locale === 'id'
                            ? 'Masuk ke dashboard owner untuk mengelola antrean, jadwal janji temu, dan mengonfigurasi asisten AI virtual.'
                            : 'Go to owner dashboard to manage queues, check booking calendars, and configure the AI virtual assistant.')
                          : (locale === 'id'
                            ? 'Pilih paket UMKM, daftarkan usaha Anda, lalu kelola antrean dan janji temu dari dashboard pemilik.'
                            : 'Choose an SMB plan, register your business, then manage queues and appointments from the owner dashboard.')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={onSwitchToOwner}
                    className="h-11 px-5 rounded-full bg-blue-600 dark:bg-[#A8C7FA] text-white dark:text-[#131314] text-sm font-black hover:bg-blue-700 dark:hover:bg-[#8AB4F8] transition-colors whitespace-nowrap"
                  >
                    {hasBusiness ? (locale === 'id' ? 'Lihat Dashboard Owner' : 'View Owner Dashboard') : (locale === 'id' ? 'Lihat Paket' : 'View Plans')}
                  </button>
                </div>
              </motion.div>
            )}

            {/* 2. NOTIFICATIONS PANEL */}
            {view === 'notifications' && (
              <motion.div
                key="notifications-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="text-[26px] font-black tracking-tight text-slate-900 dark:text-white mb-1.5">{tr('profile.notifications')}</h1>
                  <p className="text-sm text-slate-500 dark:text-[#C4C7C5] font-medium">{tr('profile.notifDesc')}</p>
                </div>

                <div className="bg-slate-50/50 dark:bg-[#131314]/20 border border-slate-100 dark:border-[#444746]/50 rounded-2xl overflow-hidden shadow-sm">
                  <div className="p-5 border-b border-gray-100 dark:border-[#444746]/50 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-[16px] text-slate-900 dark:text-white">{tr('profile.pushTitle')}</h3>
                      <p className="text-xs text-slate-500 dark:text-[#C4C7C5] mt-1">{tr('profile.pushDesc')}</p>
                    </div>
                    <Toggle active={pushEnabled} onClick={() => void handlePushToggle()} />
                  </div>

                  {notificationMessage && (
                    <div className={cn(
                      "mx-5 mb-5 flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-semibold border",
                      notificationMessage.type === 'success'
                        ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border-green-100 dark:border-green-950/30'
                        : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-950/30'
                    )}>
                      {notificationMessage.type === 'success' ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
                      <span>{notificationMessage.text}</span>
                    </div>
                  )}

                  <div className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-[16px] text-slate-900 dark:text-white">{tr('profile.emailTitle')}</h3>
                      <p className="text-xs text-slate-500 dark:text-[#C4C7C5] mt-1">{tr('profile.emailDesc')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={handleEmailTest}
                        disabled={!emailEnabled || emailTesting}
                        className="hidden sm:inline-flex h-9 items-center justify-center rounded-full border border-slate-200 dark:border-[#444746] px-3 text-xs font-bold text-slate-500 dark:text-[#C4C7C5] hover:text-blue-600 dark:hover:text-[#A8C7FA] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {emailTesting ? <Loader2 size={14} className="animate-spin" /> : (locale === 'id' ? 'Tes' : 'Test')}
                      </button>
                      <Toggle active={emailEnabled} onClick={() => void handleEmailToggle()} />
                    </div>
                  </div>

                  {emailMessage && (
                    <div className={cn(
                      "mx-5 mb-5 flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-semibold border",
                      emailMessage.type === 'success'
                        ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border-green-100 dark:border-green-950/30'
                        : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-950/30'
                    )}>
                      {emailMessage.type === 'success' ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
                      <span>{emailMessage.text}</span>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* 3. PRIVACY & SECURITY PANEL */}
            {view === 'privacy' && (
              <motion.div
                key="privacy-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="text-[26px] font-black tracking-tight text-slate-900 dark:text-white mb-1.5">{tr('profile.privacy')}</h1>
                  <p className="text-sm text-slate-500 dark:text-[#C4C7C5] font-medium">{tr('profile.privacyDesc')}</p>
                </div>

                <div className="bg-slate-50/50 dark:bg-[#131314]/20 border border-slate-100 dark:border-[#444746]/50 rounded-2xl overflow-hidden shadow-sm">
                  {/* Change Password Button */}
                  <button
                    onClick={() => {
                      setShowPasswordEditor(prev => !prev);
                      if (showPasswordEditor) resetPasswordForm();
                    }}
                    className="w-full flex items-center justify-between p-5 border-b border-gray-100 dark:border-[#444746]/50 bg-white dark:bg-[#1E1F20] hover:bg-slate-50 dark:hover:bg-[#282A2C] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-xl text-blue-600 dark:text-blue-400"><Key size={20} /></div>
                      <div>
                        <span className="font-bold text-[16px] text-slate-900 dark:text-white">{tr('profile.changePassword')}</span>
                        <p className="text-xs text-slate-500 dark:text-[#C4C7C5] mt-1">{tr('profile.changePasswordDesc')}</p>
                      </div>
                    </div>
                    <ChevronRight size={18} className={cn("text-slate-400 dark:text-[#C4C7C5] transition-transform", showPasswordEditor && "rotate-90")} />
                  </button>

                  <AnimatePresence initial={false}>
                    {showPasswordEditor && (
                      <motion.form
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        onSubmit={handlePasswordSubmit}
                        className="overflow-hidden border-b border-gray-100 dark:border-[#444746]/50 bg-slate-50 dark:bg-[#131314]/50"
                      >
                        <div className="p-5 space-y-4">
                          {[
                            { label: tr('profile.currentPassword'), value: currentPassword, setValue: setCurrentPassword },
                            { label: tr('profile.newPassword'), value: newPassword, setValue: setNewPassword },
                            { label: tr('profile.confirmNewPassword'), value: confirmPassword, setValue: setConfirmPassword },
                          ].map(field => (
                            <label key={field.label} className="block">
                              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#C4C7C5] mb-2">
                                {field.label}
                              </span>
                              <div className="relative">
                                <input
                                  type={showPasswordText ? 'text' : 'password'}
                                  value={field.value}
                                  onChange={(e) => {
                                    field.setValue(e.target.value);
                                    setPasswordMessage(null);
                                  }}
                                  className="w-full h-12 rounded-xl bg-white dark:bg-[#131314] text-slate-900 dark:text-[#E3E3E3] border border-gray-200 dark:border-[#444746] px-4 pr-12 text-[15px] font-semibold outline-none focus:border-blue-500 dark:focus:border-[#A8C7FA] transition-colors"
                                  required
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowPasswordText(prev => !prev)}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#C4C7C5] p-1 cursor-pointer"
                                  title={showPasswordText ? 'Hide password' : 'Show password'}
                                >
                                  {showPasswordText ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                              </div>
                            </label>
                          ))}

                          <div className="space-y-2">
                            <div className="flex justify-between text-xs font-bold">
                              <span className="text-slate-500">{tr('profile.passwordStrength')}</span>
                              <span className={passwordScore >= 4 ? 'text-green-600 dark:text-green-400' : passwordScore >= 2 ? 'text-blue-600 dark:text-[#A8C7FA]' : 'text-red-500'}>
                                {passwordStrengthLabel}
                              </span>
                            </div>
                            <div className="grid grid-cols-4 gap-1.5">
                              {[0, 1, 2, 3].map(index => (
                                <div
                                  key={index}
                                  className={cn("h-1.5 rounded-full transition-colors", index < passwordScore ? passwordStrengthColor : 'bg-gray-200 dark:bg-[#282A2C]')}
                                />
                              ))}
                            </div>
                            <div className="space-y-1 text-xs font-semibold">
                              <p className={newPassword.length >= 8 ? 'text-green-600 dark:text-green-400' : 'text-slate-400'}>
                                {tr('profile.passwordMin')}
                              </p>
                              {confirmPassword.length > 0 && (
                                <p className={passwordsMatch ? 'text-green-600 dark:text-green-400' : 'text-red-500'}>
                                  {passwordsMatch ? tr('profile.passwordMatch') : tr('profile.passwordNoMatch')}
                                </p>
                              )}
                            </div>
                          </div>

                          {passwordMessage && (
                            <div className={cn(
                              "flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-semibold border",
                              passwordMessage.type === 'success'
                                ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border-green-100 dark:border-green-950/30'
                                : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-950/30'
                            )}>
                              {passwordMessage.type === 'success' ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
                              <span>{passwordMessage.text}</span>
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={!passwordValid || passwordSaving}
                            className="w-full h-12 rounded-xl bg-blue-600 dark:bg-[#A8C7FA] hover:bg-blue-700 dark:hover:bg-[#8AB4F8] text-white dark:text-[#131314] font-black text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                          >
                            {passwordSaving && <Loader2 size={18} className="animate-spin" />}
                            {passwordSaving ? tr('profile.savingPassword') : tr('profile.savePassword')}
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* Location Access Row */}
                  <div className="p-5 border-b border-gray-100 dark:border-[#444746]/50 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-50 dark:bg-green-500/10 rounded-xl text-green-600 dark:text-green-400"><MapPin size={20} /></div>
                      <div>
                        <h3 className="font-bold text-[16px] text-slate-900 dark:text-white">{tr('profile.locationTitle')}</h3>
                        <p className="text-xs text-slate-500 dark:text-[#C4C7C5] mt-1">{tr('profile.locationDesc')}</p>
                      </div>
                    </div>
                    <Toggle active={locationEnabled} onClick={handleLocationToggle} />
                  </div>

                  {locationMessage && (
                    <div className={cn(
                      "mx-5 mb-5 flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-semibold border",
                      locationMessage.type === 'success'
                        ? 'bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-400 border-green-100 dark:border-green-950/30'
                        : 'bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-950/30'
                    )}>
                      {locationMessage.type === 'success' ? <CheckCircle2 size={18} className="shrink-0 mt-0.5" /> : <AlertCircle size={18} className="shrink-0 mt-0.5" />}
                      <span>{locationMessage.text}</span>
                    </div>
                  )}

                  {/* Public Profile Row */}
                  <div className="p-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-50 dark:bg-purple-500/10 rounded-xl text-purple-600 dark:text-purple-400"><Eye size={20} /></div>
                      <div>
                        <h3 className="font-bold text-[16px] text-slate-900 dark:text-white">{tr('profile.publicProfileTitle')}</h3>
                        <p className="text-xs text-slate-500 dark:text-[#C4C7C5] mt-1">{tr('profile.publicProfileDesc')}</p>
                      </div>
                    </div>
                    <Toggle active={publicProfile} onClick={() => void updateUserPreferences({ publicProfile: !publicProfile })} />
                  </div>
                </div>
              </motion.div>
            )}

            {/* 4. SETTINGS PANEL */}
            {view === 'settings' && (
              <motion.div
                key="settings-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="text-[26px] font-black tracking-tight text-slate-900 dark:text-white mb-1.5">{tr('profile.settings')}</h1>
                  <p className="text-sm text-slate-500 dark:text-[#C4C7C5] font-medium">{tr('profile.settingsDesc')}</p>
                </div>

                <div className="bg-slate-50/50 dark:bg-[#131314]/20 border border-slate-100 dark:border-[#444746]/50 rounded-2xl overflow-hidden shadow-sm">
                  {/* Theme Switcher Button */}
                  <button 
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="w-full flex items-center justify-between p-5 border-b border-gray-100 dark:border-[#444746]/50 bg-white dark:bg-[#1E1F20] hover:bg-slate-50 dark:hover:bg-[#282A2C] transition-colors text-left text-slate-800 dark:text-[#E3E3E3] cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-yellow-50 dark:bg-yellow-500/10 rounded-xl text-yellow-600 dark:text-yellow-400"><Moon size={20} /></div>
                      <span className="font-bold text-[16px] text-slate-900 dark:text-white">{tr('profile.darkMode')}</span>
                    </div>
                    <span className="text-[14px] text-slate-500 dark:text-[#C4C7C5] mr-1 uppercase font-bold tracking-wider">{theme}</span>
                  </button>

                  {/* Language Switcher */}
                  <div className="w-full flex items-center justify-between p-5 bg-white dark:bg-[#1E1F20] text-slate-800 dark:text-[#E3E3E3]">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-xl text-blue-600 dark:text-blue-400"><Globe size={20} /></div>
                      <span className="font-bold text-[16px] text-slate-900 dark:text-white">{tr('profile.language')}</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] rounded-full p-1">
                      <button
                        onClick={() => setLocale('en')}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                          locale === 'en' 
                            ? "bg-white dark:bg-[#282A2C] shadow-sm text-slate-900 dark:text-white border border-gray-200/50 dark:border-transparent" 
                            : "text-slate-400 dark:text-[#C4C7C5] hover:text-slate-600"
                        )}
                      >
                        EN
                      </button>
                      <button
                        onClick={() => setLocale('id')}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer",
                          locale === 'id' 
                            ? "bg-white dark:bg-[#282A2C] shadow-sm text-slate-900 dark:text-white border border-gray-200/50 dark:border-transparent" 
                            : "text-slate-400 dark:text-[#C4C7C5] hover:text-slate-600"
                        )}
                      >
                        ID
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-center mt-12">
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">{tr('profile.appVersion')}</p>
                </div>
              </motion.div>
            )}

            {/* 5. HELP CENTER PANEL */}
            {view === 'help' && (
              <motion.div
                key="help-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div>
                  <h1 className="text-[26px] font-black tracking-tight text-slate-900 dark:text-white mb-1.5">{tr('profile.help')}</h1>
                  <p className="text-sm text-slate-500 dark:text-[#C4C7C5] font-medium">{tr('profile.helpDesc')}</p>
                </div>

                <div className="p-5 bg-white dark:bg-[#1E1F20] border border-gray-200 dark:border-[#444746] rounded-2xl shadow-sm">
                  <h3 className="font-bold text-[18px] text-slate-900 dark:text-white mb-5">{tr('profile.faqTitle')}</h3>
                  <div className="space-y-4">
                    {t.profile.faq.map((item, idx) => (
                      <div key={idx} className={idx < t.profile.faq.length - 1 ? 'pb-4 border-b border-gray-100 dark:border-[#444746]/50' : ''}>
                        <h4 className="font-bold text-[15px] text-slate-900 dark:text-white mb-1.5">{item.q}</h4>
                        <p className="text-[14px] text-slate-500 dark:text-[#C4C7C5] leading-relaxed">{item.a}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <h3 className="font-bold text-[18px] text-slate-900 dark:text-white mt-8 mb-4">{tr('profile.contactTitle')}</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={openWhatsAppSupport}
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white hover:bg-slate-50 dark:bg-[#1E1F20] dark:hover:bg-[#282A2C] rounded-2xl shadow-sm border border-gray-200 dark:border-[#444746] active:scale-95 transition-all text-slate-800 dark:text-[#E3E3E3] cursor-pointer"
                  >
                    <div className="w-10 h-10 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center"><Phone size={20} /></div>
                    <span className="font-semibold text-[14px]">{tr('profile.callUs')}</span>
                    <span className="text-[11px] font-semibold text-slate-400">WhatsApp</span>
                  </button>
                  <button
                    onClick={openEmailSupport}
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white hover:bg-slate-50 dark:bg-[#1E1F20] dark:hover:bg-[#282A2C] rounded-2xl shadow-sm border border-gray-200 dark:border-[#444746] active:scale-95 transition-all text-slate-800 dark:text-[#E3E3E3] cursor-pointer"
                  >
                    <div className="w-10 h-10 bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-full flex items-center justify-center"><Mail size={20} /></div>
                    <span className="font-semibold text-[14px]">{tr('profile.emailUs')}</span>
                    <span className="text-[11px] font-semibold text-slate-400">Email</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Logout Confirmation Modal Overlay */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute inset-0 bg-slate-900/60 dark:bg-[#131314]/80 backdrop-blur-md"
            />
            {/* Card Modal */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-slate-805 rounded-[32px] p-6 max-w-sm w-full shadow-2xl relative z-10 flex flex-col gap-5 text-slate-800 dark:text-[#E3E3E3]"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 shadow-inner">
                  <LogOut size={22} />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                    {tr('profile.logoutConfirmTitle')}
                  </h3>
                  <p className="text-[13px] text-slate-500 dark:text-[#C4C7C5] leading-relaxed mt-1.5 font-medium">
                    {tr('profile.logoutConfirmBody')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full pt-1">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#3C3D40] text-slate-700 dark:text-[#E3E3E3] font-bold rounded-2xl text-sm transition-all cursor-pointer text-center"
                >
                  {tr('profile.logoutConfirmNo')}
                </button>
                <button
                  onClick={() => {
                    setShowLogoutConfirm(false);
                    logoutUser();
                  }}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl text-sm transition-all cursor-pointer text-center shadow-md active:scale-95"
                >
                  {tr('profile.logoutConfirmYes')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
