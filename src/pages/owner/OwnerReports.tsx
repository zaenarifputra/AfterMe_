import { Card, Button } from '../../components/ui/Base';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Sparkles, Download, CircleUser, TrendingUp, Sparkle, Award } from 'lucide-react';
import type { Business, QueueItem } from '../../types';
import { cn } from '../../lib/utils';

interface OwnerReportsProps {
  locale: 'en' | 'id';
  biz: Business;
  historyQueues: QueueItem[];
  totalGrossRevenue: number;
  totalServedToday: number;
  averageTicket: number;
  chartData: any[];
  downloadingCsv: boolean;
  csvSuccess: boolean;
  handleDownloadCSV: () => void;
  handleSimulateWalkin: () => Promise<void>;
}

export function OwnerReports({
  locale,
  biz,
  historyQueues,
  totalGrossRevenue,
  totalServedToday,
  averageTicket,
  chartData,
  downloadingCsv,
  csvSuccess,
  handleDownloadCSV,
  handleSimulateWalkin
}: OwnerReportsProps) {
  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      {/* Sandbox Mock Generator Banner */}
      <Card className="bg-gradient-to-br from-slate-900 via-slate-950 to-black text-white border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 rounded-3xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex gap-3.5 items-start">
          <div className="w-10 h-10 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl flex items-center justify-center shrink-0">
            <Sparkles size={18} className="animate-pulse" />
          </div>
          <div>
            <h5 className="font-extrabold text-[15px] text-white uppercase tracking-wider">
              {locale === 'id' ? 'Simulator Data Antrean' : 'Sandbox Operations Simulator'}
            </h5>
            <p className="text-[12.5px] text-slate-400 leading-relaxed mt-1 font-medium">
              {locale === 'id'
                ? 'Populasikan antrean toko Anda dengan pelanggan buatan untuk melihat visualisasi laporan mingguan.'
                : 'Instantly populate your live charts with random simulated guests to evaluate weekly reports.'}
            </p>
          </div>
        </div>

        <button
          onClick={handleSimulateWalkin}
          className="w-full sm:w-auto px-5 h-11 text-xs font-black bg-[#A8C7FA] hover:bg-[#8AB4F8] text-slate-900 rounded-2xl transition-all active:scale-[0.98] shrink-0"
        >
          + {locale === 'id' ? 'Simulasi Pelanggan' : 'Simulate Guest'}
        </button>
      </Card>

      {/* Bento Figures Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl">
          <span className="text-[9px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest block mb-1">
            Weekly Gross Sales
          </span>
          <div className="text-2xl font-black text-slate-950 dark:text-white">
            Rp{(totalGrossRevenue * 7).toLocaleString('id-ID')}
          </div>
          <span className="text-[10px] font-bold text-emerald-500 block mt-1">+14.6% vs forecast</span>
        </Card>

        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl">
          <span className="text-[9px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest block mb-1">
            Sessions Finished
          </span>
          <div className="text-2xl font-black text-slate-950 dark:text-white">
            {totalServedToday}
          </div>
          <span className="text-[10px] font-bold text-slate-400 dark:text-[#9AA0A6] block mt-1">Out of {historyQueues.length} guests</span>
        </Card>

        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl">
          <span className="text-[9px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest block mb-1">
            Average Ticket
          </span>
          <div className="text-2xl font-black text-slate-950 dark:text-white">
            Rp{Math.round(averageTicket).toLocaleString('id-ID')}
          </div>
          <span className="text-[10px] font-semibold text-slate-400 dark:text-[#9AA0A6] block mt-1">Per unique service basket</span>
        </Card>

        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-5 shadow-sm rounded-3xl flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest block mb-1">
              CSV Report Tool
            </span>
            <div className="text-[14px] font-extrabold text-slate-950 dark:text-white truncate">Transactions Export</div>
          </div>
          <button
            onClick={handleDownloadCSV}
            disabled={downloadingCsv}
            className="text-[11px] font-black text-blue-500 dark:text-[#A8C7FA] hover:text-blue-600 dark:hover:text-[#8AB4F8] transition-colors text-left flex items-center gap-1 mt-2 disabled:opacity-50"
          >
            <Download size={12} />
            <span>{downloadingCsv ? 'Compiling...' : csvSuccess ? '✓ Downloaded' : 'Download CSV'}</span>
          </button>
        </Card>
      </div>

      {/* Weekly Sales Chart */}
      <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-3xl shadow-sm">
        <div className="mb-6">
          <h4 className="font-extrabold text-[15px] uppercase tracking-widest text-slate-950 dark:text-white">
            {locale === 'id' ? 'Laporan Mingguan Pengunjung' : 'Weekly Traffic & Volume'}
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-1">
            {locale === 'id' ? 'Analisis jumlah pengunjung yang dilayani per hari.' : 'Analyze customer counts served on a daily basis.'}
          </p>
        </div>

        <div className="h-60 w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:hidden" />
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#303134" className="hidden dark:block" />
              <XAxis dataKey="day" fontSize={11} stroke="#9AA0A6" fontWeight="bold" />
              <YAxis fontSize={11} stroke="#9AA0A6" fontWeight="bold" />
              <Tooltip 
                contentStyle={{ 
                  borderRadius: '16px', 
                  border: '1px solid rgba(0,0,0,0.05)', 
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)',
                  background: 'rgba(255,255,255,0.95)',
                  color: '#1d1d1f'
                }} 
              />
              <Line 
                type="monotone" 
                dataKey="queues" 
                stroke="#3b82f6" 
                strokeWidth={3} 
                dot={{ r: 4, stroke: '#3b82f6', strokeWidth: 2, fill: '#ffffff' }} 
                activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 3 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Peak distribution and Staff stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Popularity Share */}
        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-3xl shadow-sm">
          <h4 className="font-extrabold text-[14px] uppercase tracking-wider text-slate-950 dark:text-white mb-5">
            {locale === 'id' ? 'Kategori Layanan Populer' : 'Popular Service Shares'}
          </h4>
          <div className="space-y-4">
            {(biz.services ?? []).slice(0, 3).map((s, idx) => {
              const sharePct = 100 - (idx * 25);
              return (
                <div key={s.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-800 dark:text-[#E3E3E3]">
                    <span className="truncate pr-4">{s.name}</span>
                    <span className="shrink-0">{sharePct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-[#131314] rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 dark:bg-[#A8C7FA] rounded-full transition-all duration-500" style={{ width: `${sharePct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Staff Ratings */}
        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-3xl shadow-sm">
          <h4 className="font-extrabold text-[14px] uppercase tracking-wider text-slate-950 dark:text-white mb-4 flex items-center gap-1.5">
            <Award size={16} className="text-amber-500" />
            <span>{locale === 'id' ? 'Indeks Staff Teraktif' : 'Staff Activity Index'}</span>
          </h4>
          <div className="space-y-3">
            {[
              { name: 'Alex M.', role: 'Senior Stylist', count: totalServedToday + 5, rating: '4.9' },
              { name: 'Sarah K.', role: 'Color Expert', count: 12, rating: '4.8' },
              { name: 'Mike T.', role: 'Director', count: 4, rating: '4.6' }
            ].map((staff, idx) => (
              <div key={idx} className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-[#303134] last:border-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-slate-50 dark:bg-[#282A2C] flex items-center justify-center text-slate-500">
                    <CircleUser size={20} />
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-950 dark:text-white">{staff.name}</div>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">{staff.role}</span>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="font-extrabold text-slate-950 dark:text-white">{staff.count} served</div>
                  <span className="text-[10px] text-amber-500 font-black">★ {staff.rating}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
