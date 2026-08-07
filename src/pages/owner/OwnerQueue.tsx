import React from 'react';
import { Card, Section, Button } from '../../components/ui/Base';
import {
  Users, History as HistoryIcon, ChevronUp, ChevronDown, Edit2,
  MessageSquare, Play, PlusCircle, Check, Sparkles, User, CalendarDays
} from 'lucide-react';
import type { Business, QueueItem } from '../../types';
import { cn } from '../../lib/utils';

interface OwnerQueueProps {
  locale: 'en' | 'id';
  biz: Business;
  bizQueues: QueueItem[];
  historyQueues: QueueItem[];
  showQueueHistory: boolean;
  setShowQueueHistory: (show: boolean) => void;
  handleMove: (index: number, direction: 'up' | 'down') => Promise<void>;
  handleUpdateNumber: (qId: string, current: number) => Promise<void>;
  setChatWith: (chat: { userId: string; userName: string } | null) => void;
  handleCompleteQueue: (qId: string) => Promise<void>;
  handleCallSpecific: (qId: string) => Promise<void>;
  isProcessing: boolean;
  walkinName: string;
  setWalkinName: (v: string) => void;
  walkinServices: string[];
  walkinServicesSetStateHack?: any; // kept for compatibility if any
  walkinNotes: string;
  setWalkinNotes: (v: string) => void;
  isAddingQueue: boolean;
  addQueueSuccess: boolean;
  handleAddManualQueue: (e: React.FormEvent) => Promise<void>;
  setWalkinServices: React.Dispatch<React.SetStateAction<string[]>>;
}

export function OwnerQueue({
  locale,
  biz,
  bizQueues,
  historyQueues,
  showQueueHistory,
  setShowQueueHistory,
  handleMove,
  handleUpdateNumber,
  setChatWith,
  handleCompleteQueue,
  handleCallSpecific,
  isProcessing,
  walkinName,
  setWalkinName,
  walkinServices,
  setWalkinServices,
  walkinNotes,
  setWalkinNotes,
  isAddingQueue,
  addQueueSuccess,
  handleAddManualQueue
}: OwnerQueueProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in-50 duration-300">
      {/* Queue Lists Column */}
      <div className="lg:col-span-2 space-y-6">
        <Section
          title={showQueueHistory ? (locale === 'id' ? 'Riwayat Selesai' : 'Completed Log') : (locale === 'id' ? 'Daftar Antrean Aktif' : 'Active Queue List')}
          action={
            <button
              onClick={() => setShowQueueHistory(!showQueueHistory)}
              className="px-4 py-2.5 bg-white dark:bg-[#1E1F20]/80 border border-slate-200 dark:border-[#303134] shadow-sm rounded-2xl text-xs font-black text-slate-700 dark:text-[#E3E3E3] flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-[#282A2C] transition-all active:scale-[0.98]"
            >
              {showQueueHistory ? <Users size={14} className="text-blue-500" /> : <HistoryIcon size={14} className="text-amber-500" />}
              <span>{showQueueHistory ? (locale === 'id' ? 'Lihat Antrean' : 'View Queues') : (locale === 'id' ? 'Lihat Riwayat' : 'View History')}</span>
            </button>
          }
        >
          <div className="space-y-4 mt-4">
            {!showQueueHistory ? (
              bizQueues.length > 0 ? (
                bizQueues.map((q, idx) => {
                  const isCalling = q.status === 'calling';
                  const isOngoing = q.status === 'ongoing';
                  return (
                    <Card
                      key={q.id}
                      className={cn(
                        "flex items-center justify-between p-4 border relative overflow-hidden transition-all duration-350 rounded-[24px] bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md",
                        isCalling 
                          ? "border-blue-300 dark:border-blue-500/40 ring-4 ring-blue-500/5 shadow-md shadow-blue-500/5" 
                          : "border-slate-200/80 dark:border-[#303134] shadow-sm hover:shadow-md"
                      )}
                    >
                      {isCalling && (
                        <div className="absolute top-0 right-0 bg-blue-500 dark:bg-[#A8C7FA] text-white dark:text-slate-900 px-4 py-0.5 rounded-bl-2xl text-[9px] font-black uppercase tracking-widest animate-pulse">
                          Calling
                        </div>
                      )}

                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        {/* Reordering Controls */}
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            onClick={() => handleMove(idx, 'up')}
                            disabled={idx === 0 || isCalling || isOngoing}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-[#282A2C] text-slate-400 dark:text-slate-500 rounded-lg disabled:opacity-10 transition-colors"
                          >
                            <ChevronUp size={16} />
                          </button>
                          <button
                            onClick={() => handleMove(idx, 'down')}
                            disabled={idx === bizQueues.length - 1 || isCalling || isOngoing}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-[#282A2C] text-slate-400 dark:text-slate-500 rounded-lg disabled:opacity-10 transition-colors"
                          >
                            <ChevronDown size={16} />
                          </button>
                        </div>

                        {/* Customer Info */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4
                              onClick={() => handleUpdateNumber(q.id, q.queueNumber)}
                              className="font-black text-[17px] text-slate-900 dark:text-white cursor-pointer hover:text-blue-500 dark:hover:text-[#A8C7FA] transition-colors flex items-center gap-1 shrink-0"
                              title={locale === 'id' ? 'Klik untuk mengubah nomor' : 'Click to change queue number'}
                            >
                              #{q.queueNumber}
                              <Edit2 size={11} className="opacity-30" />
                            </h4>
                            <span className="font-extrabold text-[15px] text-slate-800 dark:text-[#E3E3E3] truncate">
                              {q.userName}
                            </span>
                            {isOngoing && (
                              <span className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                                Ongoing
                              </span>
                            )}
                          </div>
                          
                          <p className="text-[12px] text-slate-500 dark:text-[#C4C7C5] mt-1 font-semibold flex items-center gap-1.5 flex-wrap">
                            <span className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] uppercase font-black tracking-wider",
                              q.userId.startsWith('walkin-')
                                ? "bg-slate-100 text-slate-600 dark:bg-[#282A2C] dark:text-[#E3E3E3]"
                                : "bg-blue-50 text-blue-600 dark:bg-blue-900/10 dark:text-[#A8C7FA]"
                            )}>
                              {q.userId.startsWith('walkin-') ? (locale === 'id' ? 'Walk-in' : 'Walk-in') : (locale === 'id' ? 'Online' : 'Online')}
                            </span>
                            {q.services && q.services.length > 0 && (
                              <span className="text-slate-400 dark:text-slate-500 font-medium">
                                • {q.services.length} {locale === 'id' ? 'Layanan' : 'Services'}
                              </span>
                            )}
                          </p>

                          {q.serviceNotes && Object.values(q.serviceNotes).some(n => n) && (
                            <div className="mt-2.5 p-2 bg-slate-50 dark:bg-[#131314]/40 rounded-xl border border-slate-100 dark:border-[#303134] text-[11px] text-slate-500 dark:text-[#C4C7C5] italic font-medium max-w-[90%] truncate">
                              "{Object.values(q.serviceNotes).find(n => n)}"
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Action Triggers */}
                      <div className="flex items-center gap-2.5 shrink-0 ml-4">
                        <button
                          onClick={() => setChatWith({ userId: q.userId, userName: q.userName })}
                          className="w-10 h-10 bg-slate-50 hover:bg-slate-100 dark:bg-[#282A2C] dark:hover:bg-[#383A3C] border border-slate-200/60 dark:border-[#303134] rounded-full flex items-center justify-center text-slate-600 dark:text-[#C4C7C5] transition-all active:scale-95"
                          title="Chat with Customer"
                        >
                          <MessageSquare size={15} />
                        </button>
                        
                        {isCalling ? (
                          <button
                            onClick={() => handleCompleteQueue(q.id)}
                            className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full font-black text-xs shadow-md shadow-emerald-500/10 transition-all active:scale-95"
                          >
                            {locale === 'id' ? 'Selesai' : 'Complete'}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleCallSpecific(q.id)}
                            disabled={isProcessing || isOngoing}
                            className="w-10 h-10 bg-blue-500 hover:bg-blue-600 dark:bg-[#A8C7FA] dark:hover:bg-[#8AB4F8] border border-blue-400/30 dark:border-[#A8C7FA]/30 rounded-full flex items-center justify-center text-white dark:text-slate-900 shadow-md shadow-blue-500/10 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                            title={locale === 'id' ? 'Panggil antrean ini' : 'Call this queue'}
                          >
                            <Play size={14} fill="currentColor" />
                          </button>
                        )}
                      </div>
                    </Card>
                  );
                })
              ) : (
                <div className="py-16 text-center text-slate-400 border border-dashed border-slate-200 dark:border-[#444746] rounded-3xl bg-white dark:bg-[#1E1F20]/50 backdrop-blur-md">
                  <Users size={36} className="mx-auto mb-2.5 opacity-25 text-slate-500" />
                  <p className="font-semibold text-sm">{locale === 'id' ? 'Antrean kosong saat ini.' : 'No guests currently in queue.'}</p>
                </div>
              )
            ) : (
              historyQueues.length > 0 ? (
                historyQueues.map((q) => (
                  <Card key={q.id} className="flex items-center justify-between p-4 bg-white dark:bg-[#1E1F20]/60 border border-slate-200/80 dark:border-[#303134] rounded-2xl shadow-sm">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-[15px] text-slate-950 dark:text-white">#{q.queueNumber}</span>
                        <span className="font-bold text-[14px] text-slate-700 dark:text-[#E3E3E3] truncate">{q.userName}</span>
                        <span className={cn(
                          "text-[9px] px-2 py-0.5 rounded-full font-black uppercase border tracking-wider",
                          q.status === 'completed'
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                            : "bg-red-500/10 text-red-600 border-red-500/20"
                        )}>
                          {q.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-[#C4C7C5] mt-1.5 font-semibold flex items-center gap-1">
                        <CalendarDays size={12} />
                        {new Date(q.createdAt).toLocaleDateString()} at {new Date(q.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </Card>
                ))
              ) : (
                <div className="py-16 text-center text-slate-400 border border-dashed border-slate-200 dark:border-[#444746] rounded-3xl bg-white dark:bg-[#1E1F20]/50">
                  <HistoryIcon size={36} className="mx-auto mb-2.5 opacity-25 text-slate-500" />
                  <p className="font-semibold text-sm">{locale === 'id' ? 'Belum ada riwayat antrean.' : 'No completed history found.'}</p>
                </div>
              )
            )}
          </div>
        </Section>
      </div>

      {/* Add Walkin Form Column */}
      <div className="space-y-6">
        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 shadow-sm rounded-3xl">
          <h4 className="font-black text-lg mb-4 flex items-center gap-2 text-slate-950 dark:text-white border-b border-slate-100 dark:border-[#303134] pb-3">
            <PlusCircle size={20} className="text-blue-500" />
            {locale === 'id' ? 'Tambah Antrean Manual' : 'Add Walk-in Customer'}
          </h4>

          <form onSubmit={handleAddManualQueue} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'NAMA PELANGGAN' : 'CUSTOMER NAME'}</label>
              <input
                type="text"
                required
                value={walkinName}
                onChange={e => setWalkinName(e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'PILIH LAYANAN' : 'SELECT SERVICES'}</label>
              <div className="max-h-[160px] overflow-y-auto space-y-1.5 border border-slate-200 dark:border-[#303134] p-2 rounded-2xl bg-slate-50 dark:bg-[#131314]/80 no-scrollbar">
                {(biz.services ?? []).map(s => {
                  const isSelected = walkinServices.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setWalkinServices(prev =>
                          prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id]
                        );
                      }}
                      className={cn(
                        "w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-bold transition-all text-left active:scale-[0.98]",
                        isSelected
                          ? "bg-blue-500 text-white dark:bg-[#A8C7FA] dark:text-[#131314] shadow-sm"
                          : "text-slate-700 dark:text-[#C4C7C5] hover:bg-slate-200/50 dark:hover:bg-[#282A2C]"
                      )}
                    >
                      <span className="truncate">{s.name} ({s.price === 0 ? 'Gratis' : `Rp${s.price.toLocaleString('id-ID')}`})</span>
                      {isSelected && <Check size={14} className="shrink-0 ml-2" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'CATATAN KHUSUS' : 'SPECIAL NOTES'}</label>
              <input
                type="text"
                value={walkinNotes}
                onChange={e => setWalkinNotes(e.target.value)}
                placeholder="e.g. Scissor cut only, soft styling"
                className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={isAddingQueue || walkinServices.length === 0}
              className={cn(
                "w-full h-12 mt-2 rounded-2xl font-black text-sm transition-all active:scale-[0.98] shadow-md",
                walkinServices.length > 0
                  ? "bg-blue-500 text-white hover:bg-blue-600 dark:bg-[#A8C7FA] dark:text-slate-900 dark:hover:bg-[#8AB4F8]"
                  : "bg-slate-100 text-slate-400 dark:bg-[#282A2C] dark:text-slate-600 cursor-not-allowed"
              )}
            >
              {isAddingQueue ? 'Adding...' : (locale === 'id' ? 'Daftarkan Antrean' : 'Queue Walk-in')}
            </button>

            {addQueueSuccess && (
              <p className="text-[11px] text-center text-green-500 font-bold animate-pulse mt-2">
                ✓ {locale === 'id' ? 'Antrean berhasil ditambahkan!' : 'Queue added successfully!'}
              </p>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
}
