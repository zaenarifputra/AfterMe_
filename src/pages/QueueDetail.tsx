import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ChevronLeft, MessageSquare, Phone, Clock, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import type { QueueItem } from '../types';
import { useI18n } from '../lib/useI18n';

interface QueueDetailProps {
  queue: QueueItem;
  onBack: () => void;
  onChat: (business: any) => void;
}

const formatQueueNumber = (num: number, bizName: string = '') => {
  const prefix = (bizName.toLowerCase().startsWith('the ') ? bizName.slice(4) : bizName)
    .trim()
    .charAt(0)
    .toUpperCase() || 'A';
  const padded = String(num).padStart(3, '0');
  return `${prefix}${padded}`;
};

export function QueueDetail({ queue, onBack, onChat }: QueueDetailProps) {
  const { businesses, businessQueues, cancelQueue } = useApp();
  const { tr, locale } = useI18n();
  const [elapsedText, setElapsedText] = useState('');
  const [waitText, setWaitText] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const biz = businesses.find(b => b.id === queue.businessId);
  const bizName = biz?.name || '';
  const ticketStr = formatQueueNumber(queue.queueNumber, bizName);

  // Derive real-time serving state and wait times from actual bookings/orders list
  const bizQueues = businessQueues[queue.businessId] || [];
  const activeBizQueues = bizQueues
    .filter(item => ['waiting', 'calling'].includes(item.status))
    .sort((a, b) => a.queueNumber - b.queueNumber);

  const callingItem = activeBizQueues.find(item => item.status === 'calling');
  const currentServingNum = callingItem ? callingItem.queueNumber : (biz?.currentNumber ?? 0);
  const currentServingStr = currentServingNum > 0 ? formatQueueNumber(currentServingNum, bizName) : ticketStr;

  useEffect(() => {
    const updateRealtimeTimer = () => {
      // 1. Elapsed Time Calculation
      const diffMs = Date.now() - queue.createdAt;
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
      const index = activeBizQueues.findIndex(item => item.id === queue.id);
      if (queue.status === 'calling') {
        setWaitText(tr('queue.calledProceed'));
      } else if (queue.status === 'ongoing') {
        setWaitText(tr('queue.currentlyServingYou'));
      } else if (index < 0) {
        setWaitText(tr('queue.nextInLine'));
      } else if (index === 0) {
        setWaitText(tr('queue.nextInLine'));
      } else {
        const position = index; // Number of people ahead of us
        const avgTime = biz?.avgWaitTimePerPerson ?? 5;
        const totalWaitSeconds = position * avgTime * 60;
        const elapsedSeconds = Math.floor((Date.now() - queue.createdAt) / 1000);
        const remainingSeconds = Math.max(0, totalWaitSeconds - elapsedSeconds);

        if (remainingSeconds <= 0) {
          setWaitText(tr('queue.nextInLine'));
        } else {
          const remMins = Math.floor(remainingSeconds / 60);
          const remSecs = remainingSeconds % 60;
          setWaitText(`${remMins} mins ${remSecs} secs`);
        }
      }
    };

    updateRealtimeTimer();
    const timer = setInterval(updateRealtimeTimer, 1000);
    return () => clearInterval(timer);
  }, [queue, biz, businessQueues, tr]);

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await cancelQueue(queue.id);
      onBack();
    } catch (err) {
      console.error(err);
      setIsCancelling(false);
      setShowCancelConfirm(false);
    }
  };

  // Find services selected in this queue booking
  const selectedServices = (biz?.services || []).filter(s => queue.services.includes(s.id));

  return (
    <div className="w-full max-w-[650px] mx-auto pb-12 text-black dark:text-[#E3E3E3]">
      {/* Back Button */}
      <button 
        onClick={onBack}
        className="flex items-center gap-1 text-[14px] font-bold text-slate-500 hover:text-slate-800 dark:text-[#C4C7C5] dark:hover:text-white mb-6 transition-colors cursor-pointer"
      >
        <ChevronLeft size={16} strokeWidth={2.5} />
        {tr('queue.backToQueues')}
      </button>

      {/* Main Container Card matching Mockup */}
      <div className="bg-white dark:bg-[#1E1F20] rounded-[24px] sm:rounded-[32px] border border-gray-100 dark:border-[#444746] shadow-xl p-5 sm:p-8 relative flex flex-col gap-6 sm:gap-8">
        
        {/* Header Section */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[22px] sm:text-[28px] font-black text-slate-900 dark:text-white leading-tight">
              {bizName}
            </h2>
            <p className="text-[13px] text-slate-400 dark:text-[#C4C7C5] font-semibold mt-1">
              📍 {biz?.address || 'Senopati, South Jakarta'}
            </p>
          </div>
          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {biz && (
              <button 
                onClick={() => onChat(biz)}
                className="w-11 h-11 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-100 dark:border-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all cursor-pointer"
                title="Chat with business"
              >
                <MessageSquare size={18} strokeWidth={2.5} />
              </button>
            )}
            <a 
              href="tel:0211234567"
              className="w-11 h-11 rounded-full bg-slate-50 dark:bg-[#282A2C] text-slate-500 dark:text-[#C4C7C5] flex items-center justify-center border border-slate-100 dark:border-[#444746] hover:bg-slate-100 dark:hover:bg-[#444746] transition-all"
              title="Call business"
            >
              <Phone size={18} strokeWidth={2.5} />
            </a>
          </div>
        </div>

        {/* Row divided by vertical border */}
        <div className="flex flex-col md:flex-row items-center md:items-stretch gap-6 md:gap-0 bg-slate-50/50 dark:bg-[#131314]/30 rounded-3xl p-6 border border-slate-100/50 dark:border-[#444746]/20">
          
          {/* Left Block (YOUR NUMBER) */}
          <div className="flex-1 flex flex-col items-center justify-center text-center md:pr-6">
            <span className="text-[10px] font-bold text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest mb-1">
              {tr('queue.yourNumber')}
            </span>
            <span className="text-[48px] sm:text-[64px] font-black text-blue-600 dark:text-[#A8C7FA] leading-none mb-3">
              {ticketStr}
            </span>
            <span className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-extrabold rounded-full border shadow-sm",
              queue.status === 'calling' 
                ? "bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/30"
                : "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30"
            )}>
              <span className={cn(
                "w-1.5 h-1.5 rounded-full shrink-0",
                queue.status === 'calling' ? "bg-blue-500 animate-ping" : "bg-emerald-500"
              )} />
              {queue.status === 'calling' ? tr('owner.calling') : tr('queue.activeTab')}
            </span>
          </div>

          {/* Vertical Divider */}
          <div className="hidden md:block w-px bg-slate-200 dark:bg-[#444746] self-stretch my-2" />

          {/* Right Block (STATS & ESTIMATION) */}
          <div className="flex-1 flex flex-col justify-center pl-0 md:pl-8 text-center md:text-left">
            <div>
              <span className="text-[11px] font-bold text-slate-400 dark:text-[#C4C7C5] uppercase tracking-wider block mb-1">
                {tr('queue.nowServing')}
              </span>
              <span className="text-[28px] font-black text-slate-900 dark:text-white leading-none">
                {currentServingStr}
              </span>
            </div>
            
            <div className="mt-5">
              <span className="text-[11px] font-bold text-slate-400 dark:text-[#C4C7C5] uppercase tracking-wider block mb-1">
                {tr('queue.estTime')}
              </span>
              <span className="text-[28px] font-black text-blue-600 dark:text-[#A8C7FA] leading-none">
                {waitText}
              </span>
            </div>
            
            <div className="flex items-center justify-center md:justify-start gap-1.5 text-[11px] text-slate-400 dark:text-[#C4C7C5] font-semibold mt-4">
              <Clock size={13} className="text-slate-400 dark:text-[#C4C7C5]" />
              {elapsedText}
            </div>
          </div>
        </div>

        {/* Selected Services section */}
        <div>
          <h3 className="text-[15px] font-bold text-slate-800 dark:text-white mb-3">
            {tr('queue.selectedServices')}
          </h3>
          <div className="space-y-2">
            {selectedServices.map(service => (
              <div 
                key={service.id}
                className="bg-white dark:bg-[#131314] rounded-2xl border border-gray-100 dark:border-[#444746] px-5 py-4 flex items-center justify-between shadow-sm"
              >
                <span className="text-[14px] font-extrabold text-slate-800 dark:text-[#E3E3E3]">
                  {service.name}
                </span>
                <span className="text-[12px] font-bold text-slate-400 dark:text-[#C4C7C5]">
                  {service.duration} {locale === 'id' ? 'menit' : 'min'}
                </span>
              </div>
            ))}
            {selectedServices.length === 0 && (
              <div className="text-slate-400 text-sm text-center py-4 border border-dashed rounded-2xl">
                {locale === 'id' ? 'Tidak ada layanan terpilih' : 'No services selected'}
              </div>
            )}
          </div>
        </div>

        {/* Cancel Queue Action */}
        <div className="pt-2">
          {!showCancelConfirm ? (
            <button
              onClick={() => setShowCancelConfirm(true)}
              className="w-full h-12 bg-red-50 hover:bg-red-100/70 dark:bg-red-950/20 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 rounded-2xl font-bold text-[14px] flex items-center justify-center gap-2 border border-red-100 dark:border-red-900/30 shadow-sm transition-all cursor-pointer"
            >
              <AlertTriangle size={16} strokeWidth={2.5} />
              {tr('queue.cancelButton')}
            </button>
          ) : (
            <div className="bg-red-50/50 dark:bg-red-950/10 border border-red-100 dark:border-red-900/30 rounded-2xl p-5 flex flex-col gap-4 animate-in fade-in zoom-in duration-200">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <AlertTriangle size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <h4 className="text-[14px] font-bold text-slate-900 dark:text-white">{tr('queue.confirmTitle')}</h4>
                  <p className="text-[12px] text-slate-500 dark:text-[#C4C7C5] font-medium leading-relaxed mt-0.5">
                    {tr('queue.confirmBody')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 self-end w-full sm:w-auto">
                <button
                  onClick={() => setShowCancelConfirm(false)}
                  className="flex-1 sm:flex-initial px-4 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#282A2C] dark:hover:bg-[#444746] text-slate-700 dark:text-[#E3E3E3] font-bold text-[13px] transition-colors cursor-pointer"
                  disabled={isCancelling}
                >
                  {tr('messages.deleteCancel')}
                </button>
                <button
                  onClick={handleCancel}
                  className="flex-1 sm:flex-initial px-5 h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-[13px] flex items-center justify-center gap-1.5 shadow transition-colors cursor-pointer"
                  disabled={isCancelling}
                >
                  {isCancelling ? (
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : (
                    tr('queue.confirmYes')
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
