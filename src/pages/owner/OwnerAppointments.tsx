import { Card, Section, Button } from '../../components/ui/Base';
import { Calendar, Check, X, Clock, CalendarDays } from 'lucide-react';
import type { Business, Appointment } from '../../types';
import { cn } from '../../lib/utils';

interface OwnerAppointmentsProps {
  locale: 'en' | 'id';
  biz: Business;
  bizApps: Appointment[];
  appStatusTab: 'upcoming' | 'completed' | 'cancelled';
  setAppStatusTab: (tab: 'upcoming' | 'completed' | 'cancelled') => void;
  updateAppointmentStatus: (appId: string, status: 'booked' | 'completed' | 'cancelled') => Promise<void>;
}

export function OwnerAppointments({
  locale,
  biz,
  bizApps,
  appStatusTab,
  setAppStatusTab,
  updateAppointmentStatus
}: OwnerAppointmentsProps) {
  const filteredApps = bizApps.filter(a =>
    (appStatusTab === 'upcoming' && a.status === 'booked') ||
    (appStatusTab === 'completed' && a.status === 'completed') ||
    (appStatusTab === 'cancelled' && a.status === 'cancelled')
  );

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      {/* Premium Tab Selector */}
      <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/50 dark:border-[#303134] rounded-2xl max-w-md">
        {(
          [
            { id: 'upcoming', label: locale === 'id' ? 'Mendatang' : 'Upcoming' },
            { id: 'completed', label: locale === 'id' ? 'Selesai' : 'Completed' },
            { id: 'cancelled', label: locale === 'id' ? 'Dibatalkan' : 'Cancelled' }
          ] as const
        ).map(tab => (
          <button
            key={tab.id}
            onClick={() => setAppStatusTab(tab.id)}
            className={cn(
              "flex-1 py-2.5 rounded-xl text-xs font-black transition-all duration-200 active:scale-[0.98]",
              appStatusTab === tab.id
                ? "bg-white dark:bg-[#303134] text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-[#C4C7C5] hover:text-slate-900 dark:hover:text-white"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Section title={`${locale === 'id' ? 'Janji Temu' : 'Appointments'} (${filteredApps.length})`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-4">
          {filteredApps.length > 0 ? (
            filteredApps.map(app => (
              <Card 
                key={app.id} 
                className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] flex flex-col justify-between p-5 rounded-[24px] shadow-sm hover:shadow-md transition-all duration-300"
              >
                <div className="mb-4">
                  <div className="flex justify-between items-start gap-2 mb-2.5">
                    <h4 className="font-extrabold text-[15px] text-slate-900 dark:text-white truncate">
                      {app.userName}
                    </h4>
                    <span className={cn(
                      "text-[9px] px-2 py-0.5 rounded-full font-black uppercase border tracking-wider shrink-0",
                      app.status === 'booked' ? "bg-blue-50/60 text-blue-600 border-blue-100 dark:bg-blue-900/10 dark:text-[#A8C7FA] dark:border-blue-900/20" :
                      app.status === 'completed' ? "bg-emerald-50/60 text-emerald-600 border-emerald-100 dark:bg-emerald-950/10 dark:text-emerald-400 dark:border-emerald-950/20" :
                      "bg-rose-50/60 text-rose-600 border-rose-100 dark:bg-rose-950/10 dark:text-rose-400 dark:border-rose-950/20"
                    )}>
                      {app.status === 'booked' ? (locale === 'id' ? 'Aktif' : 'Booked') : app.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 dark:text-[#C4C7C5] font-semibold mb-4">
                    <Clock size={13} className="text-slate-400 shrink-0" />
                    <span>{app.date} • {app.time}</span>
                  </div>

                  <div className="flex gap-1.5 flex-wrap">
                    {(app.services ?? []).map((sId, idx) => {
                      const service = biz.services?.find(ser => ser.id === sId);
                      return (
                        <span 
                          key={idx} 
                          className="text-[10px] bg-slate-50 dark:bg-[#282A2C]/60 border border-slate-200/50 dark:border-[#303134] px-2.5 py-1 rounded-lg font-bold text-slate-600 dark:text-[#C4C7C5]"
                        >
                          {service?.name || sId}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {app.status === 'booked' && (
                  <div className="flex gap-2.5 pt-3 border-t border-slate-100 dark:border-[#303134] mt-2">
                    <button
                      className="h-9 px-4 text-xs font-black flex-1 border border-slate-200 dark:border-[#444746] rounded-xl hover:bg-slate-50 dark:hover:bg-[#282A2C] text-slate-700 dark:text-[#E3E3E3] transition-all active:scale-95 flex items-center justify-center gap-1.5"
                      onClick={() => updateAppointmentStatus(app.id, 'cancelled')}
                    >
                      <X size={14} />
                      <span>{locale === 'id' ? 'Batal' : 'Cancel'}</span>
                    </button>
                    <button
                      className="h-9 px-4 text-xs font-black flex-1 bg-blue-500 hover:bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-[#131314] dark:hover:bg-[#8AB4F8] rounded-xl transition-all active:scale-95 flex items-center justify-center gap-1.5 shadow-sm shadow-blue-500/5"
                      onClick={() => updateAppointmentStatus(app.id, 'completed')}
                    >
                      <Check size={14} />
                      <span>{locale === 'id' ? 'Selesai' : 'Complete'}</span>
                    </button>
                  </div>
                )}
              </Card>
            ))
          ) : (
            <div className="col-span-full py-16 text-center text-slate-400 border border-dashed border-slate-200 dark:border-[#303134] rounded-3xl bg-white dark:bg-[#1E1F20]/50">
              <CalendarDays size={36} className="mx-auto mb-2.5 opacity-25 text-slate-500" />
              <p className="font-semibold text-sm">
                {locale === 'id'
                  ? `Tidak ada janji temu ${appStatusTab}.`
                  : `No ${appStatusTab} appointments found.`}
              </p>
            </div>
          )}
        </div>
      </Section>
    </div>
  );
}
