import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Store, Clock } from 'lucide-react';
import { cn } from '../lib/utils';
import type { Business, QueueItem } from '../types';
import { useI18n } from '../lib/useI18n';

interface QueuePageProps {
  onExplore: () => void;
  onSetView: (view: any) => void;
  onSelectBusiness: (business: Business) => void;
  onSelectQueue: (queue: QueueItem) => void;
}

const formatQueueNumber = (num: number, bizName: string = '') => {
  const prefix = (bizName.toLowerCase().startsWith('the ') ? bizName.slice(4) : bizName)
    .trim()
    .charAt(0)
    .toUpperCase() || 'A';
  const padded = String(num).padStart(3, '0');
  return `${prefix}${padded}`;
};

export function QueuePage({ onExplore, onSelectQueue }: QueuePageProps) {
  const { userQueues, appointments, businesses, businessQueues } = useApp();
  const { tr, locale } = useI18n();
  const [activeTab, setActiveTab] = useState<'Active' | 'Upcoming' | 'Completed'>('Active');

  const activeQueues = userQueues.filter(q => ['waiting', 'calling', 'ongoing'].includes(q.status));
  const upcomingApps = (appointments || []).filter(a => a.status === 'booked');

  return (
    <div className="w-full max-w-[1000px] mx-auto pb-12 text-black dark:text-[#E3E3E3]">
      <h1 className="text-[24px] sm:text-[32px] font-bold tracking-tight mb-4 sm:mb-6">{tr('queue.title')}</h1>
      
      {/* Tabs */}
      <div className="inline-flex bg-gray-50 dark:bg-[#131314] p-1 rounded-2xl mb-6 sm:mb-8 border border-transparent dark:border-[#444746]">
        {(['Active', 'Upcoming', 'Completed'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-3 sm:px-6 py-2 rounded-xl text-[13px] sm:text-sm font-bold transition-all cursor-pointer",
              activeTab === tab 
                ? "bg-white dark:bg-[#1E1F20] text-black dark:text-white shadow-sm border border-transparent dark:border-[#444746]" 
                : "text-gray-500 dark:text-[#C4C7C5] hover:text-gray-900 dark:hover:text-white"
            )}
          >
            {tab === 'Active' ? tr('queue.activeTab') : tab === 'Upcoming' ? tr('queue.upcomingTab') : tr('queue.completedTab')}
          </button>
        ))}
      </div>

      {activeTab === 'Active' && (
        activeQueues.length > 0 ? (
          <div className="space-y-4">
            {activeQueues.map(q => (
              <ActiveQueueCard 
                key={q.id}
                q={q}
                biz={businesses.find(b => b.id === q.businessId)}
                bizQueues={businessQueues[q.businessId] || []}
                onSelectQueue={onSelectQueue}
              />
            ))}
          </div>
        ) : (
          <div className="bg-gray-50 dark:bg-[#131314] rounded-3xl py-16 flex flex-col items-center justify-center border border-gray-100 dark:border-[#444746] border-dashed">
            <div className="w-16 h-16 mb-4 flex items-center justify-center bg-gray-100 dark:bg-[#1E1F20] rounded-full">
              <Store size={32} className="text-gray-400 dark:text-[#C4C7C5]" />
            </div>
            <h3 className="text-[20px] font-bold text-black dark:text-[#E3E3E3] mb-2">{tr('queue.noActiveQueues')}</h3>
            <p className="text-gray-500 dark:text-[#C4C7C5] text-[15px] mb-6 max-w-sm text-center">
              {tr('queue.noActiveQueuesDesc')}
            </p>
            <button 
              onClick={onExplore}
              className="bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] px-6 py-3 rounded-xl font-bold text-[14px] hover:bg-gray-800 dark:hover:bg-[#8AB4F8] transition-colors cursor-pointer"
            >
              {tr('queue.findBusinesses')}
            </button>
          </div>
        )
      )}

      {activeTab === 'Upcoming' && (
        upcomingApps.length > 0 ? (
          <div className="space-y-4">
            {upcomingApps.map(app => {
              const biz = businesses.find(b => b.id === app.businessId);
              const appDate = new Date(app.date + 'T' + app.time);
              return (
                <div key={app.id} className="bg-white dark:bg-[#1E1F20] rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-[#444746] flex justify-between items-center">
                   <div>
                     <h3 className="text-[20px] font-bold dark:text-[#E3E3E3]">{biz?.name}</h3>
                     <p className="text-gray-500 dark:text-[#C4C7C5] text-sm font-medium">
                       {appDate.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} • {app.time}
                     </p>
                   </div>
                   <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400">
                     <Clock size={24} />
                   </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="bg-gray-50 dark:bg-[#131314] rounded-3xl py-16 flex flex-col items-center justify-center border border-gray-100 dark:border-[#444746] border-dashed">
            <div className="w-16 h-16 mb-4 flex items-center justify-center bg-gray-100 dark:bg-[#1E1F20] rounded-full">
              <Clock size={32} className="text-gray-400 dark:text-[#C4C7C5]" />
            </div>
            <h3 className="text-[20px] font-bold text-black dark:text-[#E3E3E3] mb-2">{tr('queue.noUpcomingAppts')}</h3>
            <p className="text-gray-500 dark:text-[#C4C7C5] text-[15px] mb-6 max-w-sm text-center">
              {tr('queue.noUpcomingApptsDesc')}
            </p>
          </div>
        )
      )}

      {activeTab === 'Completed' && (
        <div className="bg-gray-50 dark:bg-[#131314] rounded-3xl py-16 flex flex-col items-center justify-center border border-gray-100 dark:border-[#444746] border-dashed">
           <h3 className="text-[20px] font-bold text-black dark:text-[#E3E3E3] mb-2">{tr('history.title')}</h3>
           <p className="text-gray-500 dark:text-[#C4C7C5] text-[15px] mb-6 max-w-sm text-center">
              {tr('queue.historyTabHint')}
           </p>
        </div>
      )}

    </div>
  );
}

interface ActiveQueueCardProps {
  q: QueueItem;
  biz: Business | undefined;
  bizQueues: QueueItem[];
  onSelectQueue: (queue: QueueItem) => void;
}

function ActiveQueueCard({ q, biz, bizQueues, onSelectQueue }: ActiveQueueCardProps) {
  const { tr, locale } = useI18n();
  const [elapsedText, setElapsedText] = useState('');
  const [waitText, setWaitText] = useState('');

  const bizName = biz?.name || '';
  const ticketStr = formatQueueNumber(q.queueNumber, bizName);

  const activeBizQueues = bizQueues
    .filter(item => ['waiting', 'calling'].includes(item.status))
    .sort((a, b) => a.queueNumber - b.queueNumber);

  const callingItem = activeBizQueues.find(item => item.status === 'calling');
  const currentServingNum = callingItem ? callingItem.queueNumber : (biz?.currentNumber ?? 0);
  const currentServingStr = currentServingNum > 0 ? formatQueueNumber(currentServingNum, bizName) : ticketStr;

  useEffect(() => {
    const updateRealtimeTimers = () => {
      // 1. Elapsed Time Calculation
      const diffMs = Date.now() - q.createdAt;
      const diffSecs = Math.floor(diffMs / 1000);
      let elapsed = '';
      if (diffSecs < 60) {
        elapsed = tr('queue.joinedSecondsAgo', { n: diffSecs });
      } else {
        const diffMins = Math.floor(diffSecs / 60);
        const remSecs = diffSecs % 60;
        if (diffMins < 60) {
          elapsed = tr('queue.joinedMinutesAgo', { n: diffMins, s: remSecs });
        } else {
          const diffHours = Math.floor(diffMins / 60);
          const remMins = diffMins % 60;
          elapsed = tr('queue.joinedHoursAgo', { n: diffHours, s: remMins });
        }
      }
      setElapsedText(elapsed);

      // 2. Real-time Countdown calculation for estimated wait time
      const index = activeBizQueues.findIndex(item => item.id === q.id);
      if (q.status === 'calling') {
        setWaitText(tr('queue.calledProceed'));
      } else if (index < 0) {
        setWaitText(tr('queue.nextInLine'));
      } else if (index === 0) {
        setWaitText(tr('queue.nextInLine'));
      } else {
        const position = index; // Number of people ahead of us
        const avgTime = biz?.avgWaitTimePerPerson ?? 5;
        const totalWaitSeconds = position * avgTime * 60;
        const elapsedSeconds = Math.floor((Date.now() - q.createdAt) / 1000);
        const remainingSeconds = Math.max(0, totalWaitSeconds - elapsedSeconds);

        if (remainingSeconds <= 0) {
          setWaitText(tr('queue.nextInLine'));
        } else {
          const remMins = Math.floor(remainingSeconds / 60);
          const remSecs = remainingSeconds % 60;
          setWaitText(`${remMins}m ${remSecs}s`);
        }
      }
    };

    updateRealtimeTimers();
    const interval = setInterval(updateRealtimeTimers, 1000);
    return () => clearInterval(interval);
  }, [q, biz, bizQueues, tr]);

  return (
    <div className="bg-white dark:bg-[#1E1F20] rounded-[28px] border border-gray-100 dark:border-[#444746] shadow-sm p-5 flex flex-col sm:flex-row items-center gap-6">
      {/* Left Ticket Box */}
      <div className="bg-[#EAF0F9] dark:bg-[#2A3B54]/40 w-[120px] h-[120px] rounded-2xl flex flex-col items-center justify-center shrink-0 border border-blue-50 dark:border-blue-900/10">
        <span className="text-[10px] font-bold text-blue-600 dark:text-[#A8C7FA] uppercase tracking-wider mb-1">
          {tr('queue.yourNumber')}
        </span>
        <span className="text-[36px] font-black text-blue-900 text-blue-900 dark:text-blue-200 leading-none">
          {ticketStr}
        </span>
      </div>

      {/* Right Content Panel */}
      <div className="flex-1 w-full flex flex-col min-w-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h3 className="text-[20px] font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            {bizName}
            <span className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold rounded-full border shrink-0",
              q.status === 'calling' 
                ? "bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/30"
                : "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30"
            )}>
              <span className={cn(
                "w-1.5 h-1.5 rounded-full shrink-0",
                q.status === 'calling' ? "bg-blue-500 animate-ping" : "bg-emerald-500"
              )} />
              {q.status === 'calling' ? tr('owner.calling') : tr('queue.activeTab')}
            </span>
          </h3>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-[#C4C7C5] font-medium mt-1">
          <Clock size={14} className="text-slate-400 dark:text-[#C4C7C5]" />
          {elapsedText}
        </div>

        <div className="h-px bg-gray-100 dark:bg-[#444746]/50 my-4 w-full" />

        <div className="flex items-center justify-between gap-4 flex-wrap">
          {/* Stats */}
          <div className="flex items-center gap-8">
            <div>
              <span className="text-[11px] font-bold text-slate-400 dark:text-[#C4C7C5] uppercase block mb-0.5 tracking-wider">
                {tr('queue.nowServing')}
              </span>
              <span className="text-[16px] font-black text-slate-800 dark:text-[#E3E3E3]">
                {currentServingStr}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 dark:text-[#C4C7C5] uppercase block mb-0.5 tracking-wider">
                {tr('queue.estTime')}
              </span>
              <span className="text-[16px] font-black text-blue-600 dark:text-[#A8C7FA]">
                {waitText}
              </span>
            </div>
          </div>

          {/* View Details Button */}
          {biz && (
            <button 
              onClick={() => onSelectQueue(q)}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#444746]/70 text-slate-800 dark:text-[#E3E3E3] font-bold text-xs rounded-xl shadow-sm transition-all cursor-pointer hover:shadow"
            >
              {locale === 'id' ? 'Lihat Detail' : 'View Details'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
