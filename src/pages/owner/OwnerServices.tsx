import React from 'react';
import { Card, Button } from '../../components/ui/Base';
import { Plus, X, Edit2, Trash, FileText, Clock, CircleDollarSign } from 'lucide-react';
import type { Business, Service } from '../../types';
import { cn } from '../../lib/utils';

interface OwnerServicesProps {
  locale: 'en' | 'id';
  biz: Business;
  isAddingService: boolean;
  setIsAddingService: (v: boolean) => void;
  editingService: Service | null;
  setEditingService: (s: Service | null) => void;
  serviceName: string;
  setServiceName: (v: string) => void;
  servicePrice: string;
  setServicePrice: (v: string) => void;
  serviceDuration: string;
  setServiceDuration: (v: string) => void;
  serviceDesc: string;
  setServiceDesc: (v: string) => void;
  serviceInstructions: string;
  setServiceInstructions: (v: string) => void;
  handleSaveService: (e: React.FormEvent) => Promise<void>;
  handleEditServiceClick: (service: Service) => void;
  handleDeleteServiceClick: (serviceId: string) => Promise<void>;
}

export function OwnerServices({
  locale,
  biz,
  isAddingService,
  setIsAddingService,
  editingService,
  setEditingService,
  serviceName,
  setServiceName,
  servicePrice,
  setServicePrice,
  serviceDuration,
  setServiceDuration,
  serviceDesc,
  setServiceDesc,
  serviceInstructions,
  setServiceInstructions,
  handleSaveService,
  handleEditServiceClick,
  handleDeleteServiceClick
}: OwnerServicesProps) {
  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 px-1 border-b border-slate-100 dark:border-[#303134] pb-4">
        <div>
          <h3 className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            {locale === 'id' ? 'Kelola Daftar Layanan' : 'Manage Services'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
            {locale === 'id' ? `Total: ${biz.services?.length ?? 0} Layanan` : `Total: ${biz.services?.length ?? 0} Services`}
          </p>
        </div>
        <button
          onClick={() => {
            setEditingService(null);
            setServiceName('');
            setServicePrice('');
            setServiceDuration('');
            setServiceDesc('');
            setServiceInstructions('');
            setIsAddingService(true);
          }}
          className="h-11 px-4 text-xs font-black bg-blue-500 hover:bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-slate-900 dark:hover:bg-[#8AB4F8] rounded-2xl flex items-center gap-1.5 transition-all active:scale-[0.98] shadow-md shadow-blue-500/5 w-full sm:w-auto"
        >
          <Plus size={16} />
          <span>{locale === 'id' ? 'Tambah Layanan' : 'Add Service'}</span>
        </button>
      </div>

      {isAddingService && (
        <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-3xl shadow-lg">
          <div className="flex justify-between items-center mb-5 border-b border-slate-100 dark:border-[#303134] pb-3">
            <h4 className="font-black text-[16px] text-slate-950 dark:text-white">
              {editingService ? (locale === 'id' ? 'Edit Layanan' : 'Edit Service') : (locale === 'id' ? 'Tambah Layanan Baru' : 'Add New Service')}
            </h4>
            <button
              onClick={() => { setIsAddingService(false); setEditingService(null); }}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-[#282A2C] rounded-full text-slate-400 dark:text-slate-500 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSaveService} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-wider">{locale === 'id' ? 'NAMA LAYANAN' : 'SERVICE NAME'}</label>
                <input
                  type="text" required
                  value={serviceName} onChange={e => setServiceName(e.target.value)}
                  placeholder="e.g. Classic Haircut"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-wider">{locale === 'id' ? 'HARGA (Rp)' : 'PRICE (Rp)'}</label>
                <input
                  type="number" required min="0" step="1000"
                  value={servicePrice} onChange={e => setServicePrice(e.target.value)}
                  placeholder="e.g. 10000"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-wider">{locale === 'id' ? 'DURASI (MENIT)' : 'DURATION (MINS)'}</label>
                <input
                  type="number" required min="1"
                  value={serviceDuration} onChange={e => setServiceDuration(e.target.value)}
                  placeholder="e.g. 30"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-wider">{locale === 'id' ? 'DESKRIPSI' : 'DESCRIPTION'}</label>
                <input
                  type="text"
                  value={serviceDesc} onChange={e => setServiceDesc(e.target.value)}
                  placeholder="Brief information about this service"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-wider">{locale === 'id' ? 'INSTRUKSI KHUSUS' : 'INSTRUCTIONS'}</label>
                <input
                  type="text"
                  value={serviceInstructions} onChange={e => setServiceInstructions(e.target.value)}
                  placeholder="e.g. Please arrive 10m early with dry hair"
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
            </div>

            <div className="flex gap-2.5 justify-end pt-3 border-t border-slate-100 dark:border-[#303134] mt-2">
              <button
                type="button"
                onClick={() => { setIsAddingService(false); setEditingService(null); }}
                className="h-10 px-5 rounded-2xl border border-slate-200 dark:border-[#444746] font-black text-xs text-slate-700 dark:text-[#E3E3E3] hover:bg-slate-50 dark:hover:bg-[#282A2C] transition-all active:scale-[0.98]"
              >
                {locale === 'id' ? 'Batal' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-slate-900 dark:hover:bg-[#8AB4F8] font-black text-xs transition-all active:scale-[0.98] shadow-sm"
              >
                {locale === 'id' ? 'Simpan' : 'Save Service'}
              </button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-4">
        {biz.services && biz.services.length > 0 ? (
          biz.services.map(s => (
            <Card key={s.id} className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] flex flex-col justify-between p-5 rounded-[24px] shadow-sm hover:shadow-md transition-all duration-300">
              <div>
                <div className="flex justify-between items-start gap-2 mb-1">
                  <h4 className="font-extrabold text-[16px] text-slate-950 dark:text-white truncate">{s.name}</h4>
                  <span className="text-md font-black text-emerald-600 dark:text-[#A8C7FA] shrink-0">{s.price === 0 ? 'Gratis' : `Rp${s.price.toLocaleString('id-ID')}`}</span>
                </div>
                
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold uppercase flex items-center gap-1">
                    <Clock size={12} />
                    {s.duration} mins
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold uppercase flex items-center gap-1">
                    <CircleDollarSign size={12} />
                    {locale === 'id' ? 'Berbayar' : 'Paid Service'}
                  </span>
                </div>

                {s.description && (
                  <p className="text-[12.5px] text-slate-500 dark:text-[#C4C7C5] leading-relaxed mt-3 font-medium">{s.description}</p>
                )}

                {s.instructions && (
                  <div className="mt-4 p-3 bg-slate-50 dark:bg-[#131314]/50 rounded-xl border border-slate-100 dark:border-[#303134] text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    <strong className="text-slate-600 dark:text-slate-300">{locale === 'id' ? 'Instruksi:' : 'Instructions:'}</strong> {s.instructions}
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-4 pt-3.5 border-t border-slate-100 dark:border-[#303134] justify-end">
                <button
                  onClick={() => handleEditServiceClick(s)}
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 dark:border-none dark:bg-[#282A2C] dark:hover:bg-[#383A3C] rounded-xl text-xs font-black text-slate-700 dark:text-[#C4C7C5] flex items-center gap-1.5 transition-all active:scale-[0.98]"
                >
                  <Edit2 size={12} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDeleteServiceClick(s.id)}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-100 dark:border-none dark:bg-rose-950/20 dark:hover:bg-rose-950/40 rounded-xl text-xs font-black text-rose-500 flex items-center gap-1.5 transition-all active:scale-[0.98]"
                >
                  <Trash size={12} />
                  <span>Delete</span>
                </button>
              </div>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-16 text-center text-slate-400 border border-dashed border-slate-200 dark:border-[#303134] rounded-3xl bg-white dark:bg-[#1E1F20]/50 backdrop-blur-md">
            <FileText size={36} className="mx-auto mb-2.5 opacity-25 text-slate-500" />
            <p className="font-semibold text-sm">{locale === 'id' ? 'Layanan belum tersedia.' : 'No services created yet.'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
