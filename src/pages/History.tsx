import { useApp } from '../context/AppContext';
import { ChevronLeft } from 'lucide-react';
import { EmptyState } from '../components/ui/Base';
import { useI18n } from '../lib/useI18n';

interface HistoryPageProps {
  onBack: () => void;
}

export function HistoryPage({ onBack }: HistoryPageProps) {
  const { userQueues, appointments, businesses } = useApp();
  const { tr, locale } = useI18n();

  const historyItems = [
    ...userQueues.filter(q => ['completed', 'cancelled', 'no_show'].includes(q.status)).map(q => ({
      id: q.id,
      businessId: q.businessId,
      services: q.services,
      status: q.status,
      date: new Date(q.createdAt),
      type: 'queue'
    })),
    ...appointments.filter(a => ['completed', 'cancelled', 'no_show'].includes(a.status)).map(a => ({
      id: a.id,
      businessId: a.businessId,
      services: a.services,
      status: a.status,
      date: new Date(a.date + 'T' + a.time),
      type: 'appointment'
    }))
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <div className="w-full max-w-[1200px] mx-auto pb-12 text-black dark:text-[#E3E3E3]">
      <h1 className="text-[24px] sm:text-[32px] font-bold tracking-tight mb-6 sm:mb-8">{tr('history.title')}</h1>

      {historyItems.length > 0 ? (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white dark:bg-[#1E1F20] rounded-2xl border border-gray-200 dark:border-[#444746] overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-[#444746] bg-gray-50/50 dark:bg-[#131314]">
                  <th className="py-4 px-6 text-xs font-bold text-gray-500 dark:text-[#C4C7C5] uppercase tracking-wider w-[25%]">{locale === 'id' ? 'Bisnis' : 'Business'}</th>
                  <th className="py-4 px-6 text-xs font-bold text-gray-500 dark:text-[#C4C7C5] uppercase tracking-wider w-[20%]">{locale === 'id' ? 'Tanggal' : 'Date'}</th>
                  <th className="py-4 px-6 text-xs font-bold text-gray-500 dark:text-[#C4C7C5] uppercase tracking-wider w-[40%]">{locale === 'id' ? 'Layanan' : 'Services'}</th>
                  <th className="py-4 px-6 text-xs font-bold text-gray-500 dark:text-[#C4C7C5] uppercase tracking-wider w-[15%]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#444746]">
                {historyItems.map(item => {
                  const biz = businesses.find(b => b.id === item.businessId);
                  const isCompleted = item.status === 'completed';
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-[#282A2C] transition-colors">
                       <td className="py-5 px-6">
                         <div className="font-bold text-[15px] dark:text-[#E3E3E3]">{biz?.name}</div>
                       </td>
                       <td className="py-5 px-6">
                         <div className="text-[14px] text-gray-600 dark:text-[#C4C7C5]">
                           {item.date.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {item.date.toLocaleTimeString(locale === 'id' ? 'id-ID' : 'en-US', { hour: 'numeric', minute: '2-digit' })}
                         </div>
                       </td>
                       <td className="py-5 px-6 text-[14px] text-gray-600 dark:text-[#C4C7C5]">
                         {item.services.map(sId => biz?.services.find(s => s.id === sId)?.name).filter(Boolean).join(', ')}
                       </td>
                       <td className="py-5 px-6">
                         <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold border ${
                           isCompleted 
                             ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50'
                             : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50'
                         }`}>
                           <div className={`w-3 h-3 rounded-full flex items-center justify-center border-2 ${isCompleted ? 'border-green-600' : 'border-red-600'}`}>
                             {isCompleted ? (
                               <svg width="6" height="6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                             ) : (
                               <svg width="6" height="6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                             )}
                           </div>
                           {isCompleted ? tr('owner.completed') : tr('owner.cancelled')}
                         </span>
                       </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {historyItems.map(item => {
              const biz = businesses.find(b => b.id === item.businessId);
              const isCompleted = item.status === 'completed';
              return (
                <div key={item.id} className="bg-white dark:bg-[#1E1F20] rounded-2xl border border-gray-200 dark:border-[#444746] p-4 shadow-sm">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-bold text-[15px] dark:text-[#E3E3E3] flex-1">{biz?.name}</h3>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                      isCompleted 
                        ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50'
                        : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50'
                    }`}>
                      {isCompleted ? tr('owner.completed') : tr('owner.cancelled')}
                    </span>
                  </div>
                  <p className="text-[13px] text-gray-600 dark:text-[#C4C7C5] mb-1">
                    {item.date.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {item.date.toLocaleTimeString(locale === 'id' ? 'id-ID' : 'en-US', { hour: 'numeric', minute: '2-digit' })}
                  </p>
                  <p className="text-[13px] text-gray-500 dark:text-[#C4C7C5]">
                    {item.services.map(sId => biz?.services.find(s => s.id === sId)?.name).filter(Boolean).join(', ')}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="py-12">
          <EmptyState 
            icon={ChevronLeft}
            title={tr('history.emptyTitle')}
            description={tr('history.emptyDesc')}
            action={
              <button 
                onClick={onBack}
                className="bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] px-6 py-3 rounded-xl font-bold text-[14px] mt-4 hover:bg-gray-800 dark:hover:bg-[#8AB4F8]"
              >
                {tr('detail.back')}
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
