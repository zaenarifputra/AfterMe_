import React from 'react';
import { Card } from '../../components/ui/Base';
import { 
  Play, CheckCircle, Sparkles, UserCheck, 
  Users, Activity, Wallet, Calendar, Clock 
} from 'lucide-react';
import type { Business, QueueItem, Appointment } from '../../types';
import { cn } from '../../lib/utils';

type CmsComponentConfig = NonNullable<NonNullable<Business['notificationSettings']>['cmsConfig']>['components'][number];

interface OwnerOverviewProps {
  locale: 'en' | 'id';
  biz: Business;
  bizQueues: QueueItem[];
  bizApps: Appointment[];
  historyQueues: QueueItem[];
  totalGrossRevenue: number;
  canUseCms: boolean;
  visibleCmsComponents: CmsComponentConfig[];
  toggleBusinessStatus: (bizId: string, isOpen: boolean) => Promise<void>;
  isProcessing: boolean;
  handleCallNext: () => Promise<void>;
  handleCompleteQueue: (qId: string) => Promise<void>;
}

export function OwnerOverview({
  locale,
  biz,
  bizQueues,
  bizApps,
  historyQueues,
  totalGrossRevenue,
  canUseCms,
  visibleCmsComponents,
  toggleBusinessStatus,
  isProcessing,
  handleCallNext,
  handleCompleteQueue
}: OwnerOverviewProps) {
  const activeQueuesCount = bizQueues.filter(q => q.status === 'waiting' || q.status === 'calling').length;
  const activeBookingsCount = bizApps.filter(a => a.status === 'booked').length;
  const nowServingQueue = bizQueues.find(q => q.status === 'calling');
  const nextQueue = bizQueues.find(q => q.status === 'waiting');

  const upcomingBookings = bizApps.filter(a => a.status === 'booked').slice(0, 3);
  const runwayQueues = bizQueues.filter(q => q.status === 'waiting').slice(1, 4);

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-300">
      
      {/* Quick stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Visitors Stats Card */}
        <Card className="relative bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 group overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="min-w-0">
              <p className="text-slate-400 dark:text-[#C4C7C5] text-[10px] font-black uppercase tracking-widest mb-1.5">
                {locale === 'id' ? 'PENGUNJUNG HARI INI' : "TODAY'S VISITORS"}
              </p>
              <div className="flex items-baseline gap-1">
                <h3 className="text-3xl font-black text-slate-950 dark:text-white">
                  {bizQueues.length + historyQueues.length}
                </h3>
                <span className="text-xs font-bold text-emerald-500 dark:text-emerald-400 ml-1">
                  +12%
                </span>
              </div>
            </div>
            <div className="w-10 h-10 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
              <Users size={20} />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-[#9AA0A6] font-semibold mt-2.5">
            {locale === 'id' ? 'vs minggu lalu' : 'vs last week'}
          </p>
        </Card>

        {/* Active Queues Card */}
        <Card className="relative bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 group overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="min-w-0">
              <p className="text-slate-400 dark:text-[#C4C7C5] text-[10px] font-black uppercase tracking-widest mb-1.5">
                {locale === 'id' ? 'ANTREAN AKTIF' : 'ACTIVE QUEUES'}
              </p>
              <div className="flex items-baseline gap-1">
                <h3 className="text-3xl font-black text-amber-500 dark:text-amber-400">
                  {activeQueuesCount}
                </h3>
              </div>
            </div>
            <div className="w-10 h-10 bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
              <Activity size={20} />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-[#9AA0A6] font-semibold mt-2.5">
            {locale === 'id' ? 'Sedang menunggu panggilan' : 'Awaiting calling'}
          </p>
        </Card>

        {/* Revenue Stats Card */}
        <Card className="relative bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 group overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="min-w-0">
              <p className="text-slate-400 dark:text-[#C4C7C5] text-[10px] font-black uppercase tracking-widest mb-1.5">
                {locale === 'id' ? 'PENDAPATAN ESTIMASI' : 'EST. REVENUE'}
              </p>
              <div className="flex items-baseline gap-1">
                <h3 className="text-2xl font-black text-emerald-500 dark:text-emerald-400 truncate">
                  Rp{totalGrossRevenue.toLocaleString('id-ID')}
                </h3>
              </div>
            </div>
            <div className="w-10 h-10 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
              <Wallet size={20} />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-[#9AA0A6] font-semibold mt-2.5">
            {locale === 'id' ? 'Dari transaksi selesai' : 'Completed sessions value'}
          </p>
        </Card>

        {/* Bookings Card */}
        <Card className="relative bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 group overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="min-w-0">
              <p className="text-slate-400 dark:text-[#C4C7C5] text-[10px] font-black uppercase tracking-widest mb-1.5">
                {locale === 'id' ? 'JANJI TEMU AKTIF' : 'BOOKINGS SCHEDULED'}
              </p>
              <div className="flex items-baseline gap-1">
                <h3 className="text-3xl font-black text-blue-500 dark:text-[#A8C7FA]">
                  {activeBookingsCount}
                </h3>
              </div>
            </div>
            <div className="w-10 h-10 bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-[#A8C7FA] rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110">
              <Calendar size={20} />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-[#9AA0A6] font-semibold mt-2.5">
            {locale === 'id' ? 'Mendatang di minggu ini' : 'Upcoming appointments'}
          </p>
        </Card>

      </div>

      {canUseCms && visibleCmsComponents.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {visibleCmsComponents.map(component => (
            <Card key={component.id} className="bg-blue-50/40 dark:bg-[#A8C7FA]/5 border border-blue-100 dark:border-[#A8C7FA]/10 p-5 rounded-2xl">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100/60 text-blue-600 dark:bg-[#A8C7FA]/10 dark:text-[#A8C7FA]">
                  <Sparkles size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-widest text-blue-600 dark:text-[#A8C7FA]">
                    {component.label}
                  </p>
                  <h4 className="mt-1 text-[14px] font-black leading-tight text-slate-950 dark:text-white">
                    {component.title}
                  </h4>
                  <p className="mt-2 text-[12px] font-semibold leading-relaxed text-slate-500 dark:text-[#C4C7C5]">
                    {component.body}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Main split grid: Console/AI Left, Status/Bookings Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (Console + Insights) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Live Calling Console */}
          <Card className="bg-slate-900 text-white border border-slate-800 p-6 rounded-3xl flex flex-col justify-between relative overflow-hidden shadow-xl min-h-[340px]">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-transparent opacity-40 pointer-events-none" />

            <div className="flex justify-between items-start mb-6 relative z-10">
              <div>
                <span className="text-blue-400 dark:text-[#A8C7FA] text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mb-1.5">
                  <span className="w-2 h-2 bg-blue-500 dark:bg-[#A8C7FA] rounded-full animate-pulse" />
                  Live Calling Console
                </span>
                <h4 className="font-extrabold text-[18px] text-white">
                  {locale === 'id' ? 'Layanan Antrean Utama' : 'Main Queue Terminal'}
                </h4>
              </div>

              <div className="text-right">
                <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider block mb-0.5">Total Queue</span>
                <span className="text-lg font-black text-blue-300 dark:text-[#A8C7FA]">{bizQueues.length}</span>
              </div>
            </div>

            {/* Split console grid: Now Calling, Up Next, Runway */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-y border-slate-800 py-6 mb-6 relative z-10">
              
              {/* NOW CALLING */}
              <div>
                <span className="text-slate-400 text-[10px] font-black tracking-wider block uppercase">
                  {locale === 'id' ? 'SEDANG DIPANGGIL' : 'NOW CALLING'}
                </span>
                <h3 className="text-[44px] font-black tracking-tight text-white leading-none mt-2.5">
                  #{nowServingQueue?.queueNumber ?? '---'}
                </h3>
                <p className="text-[13px] text-slate-300 font-semibold mt-3 truncate flex items-center gap-1.5">
                  <UserCheck size={14} className="text-emerald-400 shrink-0" />
                  {nowServingQueue?.userName || (locale === 'id' ? 'Tidak ada pelanggan' : 'No guest active')}
                </p>
              </div>

              {/* UP NEXT */}
              <div className="border-l border-slate-800 pl-6">
                <span className="text-slate-400 text-[10px] font-black tracking-wider block uppercase">
                  {locale === 'id' ? 'BERIKUTNYA' : 'UP NEXT'}
                </span>
                <h3 className="text-[34px] font-extrabold text-slate-400 leading-none mt-3.5">
                  #{nextQueue?.queueNumber ?? '---'}
                </h3>
                <p className="text-[12px] text-slate-500 font-semibold mt-3.5 truncate">
                  {nextQueue?.userName || '---'}
                </p>
              </div>

              {/* QUEUE RUNWAY PREVIEW */}
              <div className="border-l border-slate-800 pl-6 flex flex-col justify-start">
                <span className="text-slate-400 text-[10px] font-black tracking-wider block uppercase mb-2">
                  {locale === 'id' ? 'ANTREAN BERIKUTNYA' : 'QUEUE RUNWAY'}
                </span>
                <div className="space-y-1.5 overflow-y-auto no-scrollbar max-h-[110px]">
                  {runwayQueues.length > 0 ? (
                    runwayQueues.map((q) => (
                      <div key={q.id} className="flex items-center justify-between p-2 bg-slate-800/40 rounded-xl border border-slate-800/60">
                        <div className="min-w-0 flex-1 pr-1.5">
                          <p className="text-[11px] font-bold text-slate-200 truncate">#{q.queueNumber} {q.userName}</p>
                          <p className="text-[8px] text-slate-500 truncate mt-0.5">
                            {q.services.length} {locale === 'id' ? 'Layanan' : 'Services'}
                          </p>
                        </div>
                        <span className="text-[8px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-1 rounded font-black uppercase tracking-wider shrink-0 scale-90">
                          Wait
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] text-slate-600 italic mt-3">{locale === 'id' ? 'Tidak ada antrean lain' : 'No other guests'}</p>
                  )}
                </div>
              </div>

            </div>

            {/* Action buttons */}
            <div className="flex gap-3 relative z-10">
              <button
                onClick={handleCallNext}
                disabled={isProcessing || !biz.isOpen || bizQueues.filter(q => q.status === 'waiting').length === 0}
                className="flex-1 h-12 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-black text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-40 disabled:hover:bg-blue-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play size={16} fill="currentColor" />
                <span>{isProcessing ? 'Calling...' : (locale === 'id' ? 'Panggil Berikutnya' : 'Call Next')}</span>
              </button>

              {nowServingQueue && (
                <button
                  onClick={() => handleCompleteQueue(nowServingQueue.id)}
                  className="h-12 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle size={16} />
                  <span>{locale === 'id' ? 'Selesai' : 'Complete'}</span>
                </button>
              )}
            </div>
          </Card>

          {/* AI Daily Insight */}
          <Card className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 text-white flex items-start gap-4 p-6 rounded-3xl shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center shrink-0 border border-amber-500/20 text-amber-500">
              <Sparkles size={20} className="animate-pulse" />
            </div>
            <div className="space-y-1">
              <h5 className="font-black text-[11px] uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                DAILY AI CO-PILOT INSIGHT
              </h5>
              <p className="text-[14px] leading-relaxed text-slate-300 font-medium">
                "Tingkat kunjungan toko Anda meningkat <span className="text-emerald-400 font-extrabold">+14%</span> dibanding jam operasional hari Rabu kemarin. Pelanggan paling ramai memilih layanan <strong className="text-blue-300 dark:text-[#A8C7FA]">{biz.services?.[0]?.name || 'Utama'}</strong>. Pastikan staff Anda berada di kursi ketersediaan."
              </p>
            </div>
          </Card>
          
        </div>

        {/* Right Column (Store Status + Upcoming Bookings mini-widget) */}
        <div className="lg:col-span-1 space-y-6 w-full">
          
          {/* Store Availability Status */}
          <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-3xl flex flex-col justify-between shadow-sm min-h-[200px]">
            <div>
              <h4 className="font-extrabold text-[17px] mb-1.5 text-slate-950 dark:text-white">
                {locale === 'id' ? 'Status Toko' : 'Store Availability'}
              </h4>
              <p className="text-[12px] text-slate-500 dark:text-[#C4C7C5] leading-relaxed mb-5 font-medium">
                {locale === 'id'
                  ? 'Ubah ketersediaan toko secara instan.'
                  : 'Change your shop online availability.'}
              </p>
            </div>

            <div className="space-y-4">
              <div className={cn(
                "flex items-center gap-3.5 p-4 rounded-2xl border transition-all duration-300",
                biz.isOpen 
                  ? "border-emerald-500/25 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400" 
                  : "border-slate-200 dark:border-[#303134] bg-slate-50 dark:bg-[#131314] text-slate-500 dark:text-slate-400"
              )}>
                <div className="relative flex items-center justify-center">
                  <div className={cn("w-3.5 h-3.5 rounded-full z-10", biz.isOpen ? 'bg-emerald-500' : 'bg-slate-400')} />
                  {biz.isOpen && <div className="w-3.5 h-3.5 bg-emerald-500 rounded-full absolute animate-ping opacity-75" />}
                </div>
                <div className="min-w-0">
                  <span className="font-black text-[13px] tracking-wider block">
                    {biz.isOpen ? 'STORE ONLINE' : 'STORE OFFLINE'}
                  </span>
                  <p className="text-[11px] opacity-80 mt-0.5 font-medium truncate">
                    {biz.isOpen 
                      ? (locale === 'id' ? 'Menerima antrean baru' : 'Accepting new clients') 
                      : (locale === 'id' ? 'Sedang tutup/istirahat' : 'Closed / On break')}
                  </p>
                </div>
              </div>

              <button
                onClick={() => toggleBusinessStatus(biz.id, !biz.isOpen)}
                className={cn(
                  "w-full h-12 rounded-2xl font-black text-sm transition-all active:scale-[0.98] border shadow-sm cursor-pointer",
                  biz.isOpen 
                    ? "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800 dark:bg-[#303134] dark:hover:bg-[#3c4043] dark:border-[#444746] dark:text-white"
                    : "bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white dark:bg-emerald-50 dark:hover:bg-emerald-600 dark:border-emerald-500"
                )}
              >
                {biz.isOpen 
                  ? (locale === 'id' ? 'Tutup Toko (Offline)' : 'Set Offline') 
                  : (locale === 'id' ? 'Buka Toko (Online)' : 'Set Online')}
              </button>
            </div>
          </Card>

          {/* Upcoming Bookings Schedule Widget */}
          <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-3xl shadow-sm flex flex-col justify-between">
            <div>
              <h4 className="font-extrabold text-[17px] mb-1.5 text-slate-950 dark:text-white flex items-center gap-2">
                <Calendar size={18} className="text-blue-500" />
                <span>{locale === 'id' ? 'Janji Temu Hari Ini' : 'Today\'s Bookings'}</span>
              </h4>
              <p className="text-[12px] text-slate-500 dark:text-[#C4C7C5] leading-relaxed mb-4 font-medium">
                {locale === 'id' ? 'Jadwal janji temu aktif mendatang.' : 'Active upcoming bookings scheduler.'}
              </p>
            </div>
            
            <div className="space-y-3 max-h-[200px] overflow-y-auto no-scrollbar">
              {upcomingBookings.length > 0 ? (
                upcomingBookings.map((app) => (
                  <div key={app.id} className="p-3 bg-slate-50 dark:bg-[#131314]/40 border border-slate-100 dark:border-[#303134] rounded-2xl flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-[13px] font-black text-slate-900 dark:text-white truncate">{app.userName}</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold mt-0.5 flex items-center gap-1">
                        <Clock size={11} /> {app.time}
                      </p>
                    </div>
                    <span className="text-[9px] bg-blue-50/60 text-blue-600 border border-blue-100 dark:bg-blue-900/10 dark:text-[#A8C7FA] dark:border-blue-900/20 px-2 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0">
                      Booked
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-[#303134] rounded-2xl">
                  <p className="text-xs font-semibold">{locale === 'id' ? 'Tidak ada booking hari ini' : 'No bookings today'}</p>
                </div>
              )}
            </div>
          </Card>

        </div>

      </div>

    </div>
  );
}
