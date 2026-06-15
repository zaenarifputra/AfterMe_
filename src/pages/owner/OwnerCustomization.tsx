import React, { useState } from 'react';
import { Card } from '../../components/ui/Base';
import { 
  Sparkles, Check, Sliders, Settings, 
  MapPin, Star, Heart, MessageCircle, Clock, 
  Store, Palette, Link2, AlertCircle
} from 'lucide-react';
import type { Business } from '../../types';
import { cn } from '../../lib/utils';

interface CmsComponentConfig {
  id: string;
  label: string;
  enabled: boolean;
  title: string;
  body: string;
}

interface OwnerCustomizationProps {
  locale: 'en' | 'id';
  biz: Business;
  shopName: string;
  setShopName: (v: string) => void;
  shopSlug: string;
  setShopSlug: (v: string) => void;
  shopDesc: string;
  setShopDesc: (v: string) => void;
  shopHours: string;
  setShopHours: (v: string) => void;
  shopAddress: string;
  setShopAddress: (v: string) => void;
  shopNotes: string;
  setShopNotes: (v: string) => void;
  shopImageUrl: string;
  setShopImageUrl: (v: string) => void;
  shopImages: string[];
  setShopImages: React.Dispatch<React.SetStateAction<string[]>>;
  accentColor: string;
  setAccentColor: (v: string) => void;
  canUseCms: boolean;
  cmsComponents: CmsComponentConfig[];
  setCmsComponents: React.Dispatch<React.SetStateAction<CmsComponentConfig[]>>;
  handleSaveCmsComponents: () => Promise<void>;
  isSavingCms: boolean;
  cmsSuccess: boolean;
  handleSaveProfile: () => Promise<void>;
  isSavingProfile: boolean;
  profileSuccess: boolean;
  profileError: string;
}

export function OwnerCustomization({
  locale,
  biz,
  shopName,
  setShopName,
  shopSlug,
  setShopSlug,
  shopDesc,
  setShopDesc,
  shopHours,
  setShopHours,
  shopAddress,
  setShopAddress,
  shopNotes,
  setShopNotes,
  shopImageUrl,
  setShopImageUrl,
  shopImages,
  setShopImages,
  accentColor,
  setAccentColor,
  canUseCms,
  cmsComponents,
  setCmsComponents,
  handleSaveCmsComponents,
  isSavingCms,
  cmsSuccess,
  handleSaveProfile,
  isSavingProfile,
  profileSuccess,
  profileError
}: OwnerCustomizationProps) {
  const [activeSubTab, setActiveSubTab] = useState<'profile' | 'branding'>('profile');
  const slugChangeCount = biz.slugChangeCount ?? 0;
  const activePlanId = biz.notificationSettings?.planId ?? 'starter';
  const slugChangeLimit = activePlanId === 'starter' ? 0 : 2;
  const canUploadCustomGallery = activePlanId !== 'starter';
  const slugChangesRemaining = Math.max(0, slugChangeLimit - slugChangeCount);
  const slugLocked = slugChangesRemaining === 0 && shopSlug !== (biz.slug ?? '');
  const configuredDomain = (import.meta.env.VITE_APP_DOMAIN as string | undefined)?.trim() || 'afterme.my.id';
  const rootHost = configuredDomain;
  const publicProtocol = 'https';
  const publicUrl = shopSlug ? `${publicProtocol}://${shopSlug}.${rootHost}` : (locale === 'id' ? 'Atur slug dahulu' : 'Set a slug first');
  const normalizeSlugInput = (value: string) => value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 48);
  const uploadImageAsDataUrl = (file: File, onDone: (value: string) => void) => {
    if (!file.type.startsWith('image/')) return;
    if (file.size > 1_000_000) {
      alert(locale === 'id' ? 'Ukuran gambar maksimal 1 MB.' : 'Maximum image size is 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onDone(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in-50 duration-300">
      
      {/* LEFT COLUMN: Editing Forms */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Sub-Tabs: Menu style matching User settings profile */}
        <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-[#1E1F20]/80 border border-slate-200/50 dark:border-[#303134] rounded-2xl max-w-sm">
          <button
            type="button"
            onClick={() => setActiveSubTab('profile')}
            className={cn(
              "flex-1 py-2.5 rounded-xl text-xs font-black transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer",
              activeSubTab === 'profile'
                ? "bg-white dark:bg-[#303134] text-slate-950 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-[#C4C7C5] hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <Store size={14} />
            <span>{locale === 'id' ? 'Profil Toko' : 'Shop Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('branding')}
            className={cn(
              "flex-1 py-2.5 rounded-xl text-xs font-black transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer",
              activeSubTab === 'branding'
                ? "bg-white dark:bg-[#303134] text-slate-950 dark:text-white shadow-sm"
                : "text-slate-500 dark:text-[#C4C7C5] hover:text-slate-900 dark:hover:text-white"
            )}
          >
            <Palette size={14} />
            <span>{locale === 'id' ? 'Branding & CMS' : 'Branding & CMS'}</span>
          </button>
        </div>

        {/* Tab 1: Shop Profile Settings */}
        {activeSubTab === 'profile' && (
          <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-[28px] shadow-sm space-y-6">
            <h3 className="text-base font-extrabold text-slate-950 dark:text-white pb-3 border-b border-slate-100 dark:border-[#303134] flex items-center gap-2">
              <Settings size={18} className="text-blue-500" />
              <span>{locale === 'id' ? 'Informasi Identitas Bisnis' : 'Business Identity Details'}</span>
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'NAMA BISNIS' : 'BUSINESS NAME'}</label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={e => setShopName(e.target.value)}
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'KATEGORI' : 'CATEGORY'}</label>
                  <input
                    type="text" disabled
                    value={biz.category}
                    className="w-full h-11 px-4 bg-slate-100/50 dark:bg-black/20 border border-slate-200/50 dark:border-[#303134]/60 rounded-2xl outline-none text-[14px] font-semibold text-slate-400 dark:text-slate-500 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="rounded-[22px] border border-blue-100 bg-blue-50/30 p-4 dark:border-[#A8C7FA]/20 dark:bg-[#A8C7FA]/5 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-[#A8C7FA] flex items-center gap-1.5">
                      <Link2 size={13} />
                      {locale === 'id' ? 'Link Toko Publik' : 'Public Store Link'}
                    </p>
                    <p className="mt-1 text-[12px] font-semibold text-slate-500 dark:text-[#C4C7C5]">
                      {locale === 'id'
                        ? 'Pelanggan bisa membuka halaman toko langsung dari subdomain ini.'
                        : 'Customers can open this store directly from this subdomain.'}
                    </p>
                  </div>
                  <span className={cn(
                    "w-fit rounded-full px-3 py-1 text-[10px] font-black",
                    activePlanId === 'starter'
                      ? "bg-white text-blue-600 dark:bg-[#131314] dark:text-[#A8C7FA]"
                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  )}>
                    {`${slugChangeCount}/${slugChangeLimit} ${locale === 'id' ? 'edit link' : 'link edits'}`}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto] md:items-end">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">
                      {locale === 'id' ? 'SLUG / SUBDOMAIN' : 'SLUG / SUBDOMAIN'}
                    </label>
                    <div className="flex items-center rounded-2xl border border-slate-200 bg-white dark:border-[#303134] dark:bg-[#131314]/80 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500">
                      <input
                        type="text"
                        value={shopSlug}
                        onChange={e => setShopSlug(normalizeSlugInput(e.target.value))}
                        placeholder="nama-toko"
                        className="min-w-0 flex-1 h-11 px-4 bg-transparent outline-none text-[14px] font-semibold text-slate-950 dark:text-white"
                      />
                      <span className="hidden sm:block border-l border-slate-200 px-3 text-[12px] font-bold text-slate-400 dark:border-[#303134] dark:text-slate-500">
                        .{rootHost}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-[12px] font-bold text-slate-600 dark:border-[#303134] dark:bg-[#131314] dark:text-[#C4C7C5]">
                    {publicUrl}
                  </div>
                </div>

                {(
                  <div className={cn(
                    "flex items-start gap-2 rounded-2xl p-3 text-[11px] font-semibold leading-relaxed",
                    slugChangesRemaining > 0
                      ? "bg-white text-slate-500 dark:bg-[#131314]/70 dark:text-[#C4C7C5]"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                  )}>
                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                    <span>
                      {slugChangesRemaining > 0
                        ? (locale === 'id'
                          ? `Paket ${activePlanId} masih punya ${slugChangesRemaining} kesempatan edit link toko.`
                          : `${activePlanId} plan has ${slugChangesRemaining} store-link edits left.`)
                        : (locale === 'id'
                          ? `Batas edit link toko paket ${activePlanId} sudah habis.`
                          : `${activePlanId} store-link edit limit has been used.`)}
                    </span>
                  </div>
                )}

                {slugLocked && (
                  <div className="rounded-2xl bg-red-500/10 border border-red-500/20 p-3 text-[11px] font-bold text-red-500">
                    {locale === 'id'
                      ? 'Link baru tidak bisa disimpan karena batas edit paket sudah habis.'
                      : 'The new link cannot be saved because the plan edit limit is used.'}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'DESKRIPSI SINGKAT' : 'SHORT DESCRIPTION'}</label>
                <input
                  type="text"
                  value={shopDesc}
                  onChange={e => setShopDesc(e.target.value)}
                  className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'JAM OPERASIONAL' : 'OPENING HOURS'}</label>
                  <input
                    type="text"
                    value={shopHours}
                    onChange={e => setShopHours(e.target.value)}
                    placeholder="e.g. 09:00 - 19:00"
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'ALAMAT LOKASI' : 'ADDRESS'}</label>
                  <input
                    type="text"
                    value={shopAddress}
                    onChange={e => setShopAddress(e.target.value)}
                    className="w-full h-11 px-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200/80 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase tracking-widest">{locale === 'id' ? 'CATATAN KUNJUNGAN BAGI PELANGGAN' : 'VISITOR NOTICE / CATATAN KUNJUNGAN'}</label>
                <textarea
                  value={shopNotes}
                  onChange={e => setShopNotes(e.target.value)}
                  rows={3}
                  placeholder="e.g. Mohon datang 10 menit sebelum antrean dimulai..."
                  className="w-full p-4 bg-slate-50 dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[14px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                />
              </div>

              <div className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-4 dark:border-[#303134] dark:bg-[#131314]/50 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-[#C4C7C5]">
                      {locale === 'id' ? 'Media & Gallery Publik' : 'Public Media & Gallery'}
                    </p>
                    <p className="mt-1 text-[12px] font-semibold text-slate-500 dark:text-[#C4C7C5]">
                      {locale === 'id'
                        ? 'Gambar utama dan gallery ini tampil di halaman toko pelanggan.'
                        : 'This hero image and gallery appear on the customer storefront.'}
                    </p>
                  </div>
                  <span className={cn(
                    'w-fit rounded-full px-3 py-1 text-[10px] font-black',
                    canUploadCustomGallery
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  )}>
                    {canUploadCustomGallery
                      ? (locale === 'id' ? 'Upload bebas' : 'Custom upload')
                      : (locale === 'id' ? 'Paket gratis terbatas' : 'Free plan limited')}
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-[#C4C7C5]">
                    {locale === 'id' ? 'Gambar Utama' : 'Hero Image'}
                  </label>
                  <div className="grid gap-3 md:grid-cols-[160px_1fr] md:items-center">
                    <div className="h-24 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#303134] dark:bg-[#1E1F20]">
                      <img
                        src={shopImageUrl || biz.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80'}
                        alt={shopName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="space-y-2">
                      <input
                        type="url"
                        value={shopImageUrl}
                        onChange={e => setShopImageUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full h-11 px-4 bg-white dark:bg-[#131314]/80 border border-slate-200 dark:border-[#303134] rounded-2xl outline-none text-[13px] font-semibold text-slate-950 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      />
                      {canUploadCustomGallery && (
                        <label className="inline-flex h-9 cursor-pointer items-center rounded-xl bg-slate-900 px-4 text-[11px] font-black text-white transition-all hover:bg-black active:scale-[0.98] dark:bg-[#A8C7FA] dark:text-slate-950">
                          {locale === 'id' ? 'Upload Gambar Utama' : 'Upload Hero Image'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={event => {
                              const file = event.target.files?.[0];
                              if (file) uploadImageAsDataUrl(file, setShopImageUrl);
                              event.currentTarget.value = '';
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-[#C4C7C5]">
                      Gallery
                    </label>
                    {canUploadCustomGallery && (
                      <label className="inline-flex h-8 cursor-pointer items-center rounded-xl bg-blue-50 px-3 text-[10px] font-black text-blue-600 transition-all hover:bg-blue-100 active:scale-[0.98] dark:bg-blue-500/10 dark:text-[#A8C7FA]">
                        {locale === 'id' ? 'Tambah Foto' : 'Add Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={event => {
                            const file = event.target.files?.[0];
                            if (file) uploadImageAsDataUrl(file, value => setShopImages(prev => [...prev, value].slice(0, 8)));
                            event.currentTarget.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {shopImages.map((image, index) => (
                      <div key={`${image}-${index}`} className="group relative h-20 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#303134] dark:bg-[#1E1F20]">
                        <img src={image} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setShopImages(prev => prev.filter((_, itemIndex) => itemIndex !== index))}
                          className="absolute right-1.5 top-1.5 rounded-full bg-black/70 px-2 py-1 text-[10px] font-black text-white opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          {locale === 'id' ? 'Hapus' : 'Remove'}
                        </button>
                      </div>
                    ))}
                    {shopImages.length < 8 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextImage = shopImageUrl || biz.imageUrl;
                          if (nextImage) setShopImages(prev => [...prev, nextImage].slice(0, 8));
                        }}
                        className="h-20 rounded-2xl border border-dashed border-slate-300 text-[11px] font-black text-slate-400 transition-all hover:border-blue-400 hover:text-blue-500 dark:border-[#444746]"
                      >
                        {locale === 'id' ? 'Pakai Gambar Utama' : 'Use Hero Image'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-[#303134] flex items-center gap-3.5 mt-2">
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={isSavingProfile || slugLocked}
                className="h-11 px-5 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-slate-900 dark:hover:bg-[#8AB4F8] font-black text-xs transition-all active:scale-[0.98] shadow-md cursor-pointer disabled:opacity-40"
              >
                {isSavingProfile ? 'Saving...' : (locale === 'id' ? 'Simpan Perubahan' : 'Save Changes')}
              </button>
              {profileSuccess && (
                <span className="text-[11px] text-emerald-500 font-extrabold animate-pulse">
                  ✓ {locale === 'id' ? 'Profil diperbarui!' : 'Profile updated successfully!'}
                </span>
              )}
              {profileError && (
                <span className="text-[11px] text-red-500 font-extrabold">
                  {profileError}
                </span>
              )}
            </div>
          </Card>
        )}

        {/* Tab 2: Branding Colors & Mini CMS */}
        {activeSubTab === 'branding' && (
          <Card className="bg-white dark:bg-[#1E1F20]/60 backdrop-blur-md border border-slate-200/80 dark:border-[#303134] p-6 rounded-[28px] shadow-sm space-y-6">
            <h3 className="text-base font-extrabold text-slate-950 dark:text-white pb-3 border-b border-slate-100 dark:border-[#303134] flex items-center gap-2">
              <Palette size={18} className="text-blue-500" />
              <span>{locale === 'id' ? 'Warna Tema & Mini CMS' : 'Brand Coloring & Layout Widgets'}</span>
            </h3>

            {/* Accent Color Chooser */}
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 dark:text-[#C4C7C5] uppercase block tracking-widest">{locale === 'id' ? 'PILIH ACCENT COLOR DI FRONTEND' : 'THEME BRANDING ACCENT COLOR'}</label>
              <div className="flex flex-wrap gap-3 pt-1">
                {['#A8C7FA', '#007AFF', '#30D158', '#FF453A', '#BF5AF2', '#FF9F0A'].map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAccentColor(color)}
                    className={cn(
                      "w-9 h-9 rounded-full border-2 transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center text-white dark:text-slate-950 cursor-pointer",
                      accentColor === color 
                        ? "border-slate-800 dark:border-white ring-2 ring-blue-500/20 scale-110 shadow-sm" 
                        : "border-transparent"
                    )}
                    style={{ backgroundColor: color }}
                  >
                    {accentColor === color && <Check size={14} className={cn("stroke-[3px]", color === '#A8C7FA' ? "text-slate-900" : "")} />}
                  </button>
                ))}
              </div>
            </div>

            {/* Save Profile for Accent Color switch */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={isSavingProfile || slugLocked}
                className="h-10 px-5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white dark:bg-[#A8C7FA] dark:text-slate-900 dark:hover:bg-[#8AB4F8] font-black text-xs transition-all active:scale-[0.98] cursor-pointer shadow-sm disabled:opacity-40"
              >
                {isSavingProfile ? 'Saving...' : (locale === 'id' ? 'Terapkan Warna' : 'Apply Accent Color')}
              </button>
              {profileError && (
                <p className="mt-2 text-[11px] font-bold text-red-500">{profileError}</p>
              )}
            </div>

            {canUseCms ? (
              <div className="space-y-4 rounded-[20px] border border-blue-100 bg-blue-50/20 p-5 dark:border-[#A8C7FA]/20 dark:bg-[#A8C7FA]/5 mt-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-blue-100/60 dark:border-[#A8C7FA]/10 pb-3">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-blue-600 dark:text-[#A8C7FA]">
                      {locale === 'id' ? 'Mini CMS Paket Pro' : 'Pro Plan Mini CMS'}
                    </p>
                    <h4 className="text-[14px] font-black text-slate-950 dark:text-white mt-0.5">
                      {locale === 'id' ? 'Edit Komponen Pengumuman' : 'Edit Dashboard Widgets'}
                    </h4>
                  </div>
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-[10px] font-black text-white dark:bg-[#A8C7FA] dark:text-slate-950 shadow-sm shrink-0">
                    <Sparkles size={12} />
                    Pro Widget
                  </span>
                </div>

                <div className="space-y-3.5 mt-3">
                  {cmsComponents.map(component => (
                    <div key={component.id} className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm dark:border-[#303134] dark:bg-[#1E1F20]/40">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[13px] font-black text-slate-950 dark:text-white">{component.label}</p>
                          <p className="mt-0.5 text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                            {component.enabled ? (locale === 'id' ? 'Aktif' : 'Visible') : (locale === 'id' ? 'Nonaktif' : 'Hidden')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setCmsComponents(prev => prev.map(item => item.id === component.id ? { ...item, enabled: !item.enabled } : item))}
                          className={cn(
                            "relative h-5.5 w-10 rounded-full p-0.5 transition-all shadow-inner shrink-0 cursor-pointer",
                            component.enabled ? "bg-blue-500 dark:bg-[#A8C7FA]" : "bg-slate-200 dark:bg-[#444746]"
                          )}
                        >
                          <span className={cn(
                            "block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform dark:bg-[#131314]",
                            component.enabled ? "translate-x-4.5" : "translate-x-0"
                          )} />
                        </button>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-[#C4C7C5]">
                            {locale === 'id' ? 'Judul' : 'Title'}
                          </label>
                          <input
                            type="text"
                            value={component.title}
                            onChange={e => setCmsComponents(prev => prev.map(item => item.id === component.id ? { ...item, title: e.target.value } : item))}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 text-[12.5px] font-bold text-slate-950 outline-none dark:border-[#303134] dark:bg-[#131314] dark:text-white focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 dark:text-[#C4C7C5]">
                            {locale === 'id' ? 'Isi Deskripsi' : 'Body Text'}
                          </label>
                          <input
                            type="text"
                            value={component.body}
                            onChange={e => setCmsComponents(prev => prev.map(item => item.id === component.id ? { ...item, body: e.target.value } : item))}
                            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-2.5 text-[12.5px] font-semibold text-slate-950 outline-none dark:border-[#303134] dark:bg-[#131314] dark:text-white focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    onClick={handleSaveCmsComponents}
                    disabled={isSavingCms}
                    className="h-10 px-5 rounded-2xl bg-slate-900 hover:bg-black text-white dark:bg-[#A8C7FA] dark:text-slate-900 dark:hover:bg-[#8AB4F8] text-xs font-black transition-all active:scale-[0.98] shadow-sm disabled:opacity-40 cursor-pointer"
                  >
                    {isSavingCms ? 'Saving...' : (locale === 'id' ? 'Simpan Mini CMS' : 'Save Mini CMS')}
                  </button>
                  {cmsSuccess && (
                    <span className="text-[11px] font-bold text-emerald-500 animate-pulse">
                      {locale === 'id' ? 'Widget CMS diperbarui!' : 'CMS widgets updated!'}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-[20px] bg-slate-50 dark:bg-[#131314]/40 border border-slate-100 dark:border-[#303134] text-center">
                <Sliders size={20} className="mx-auto mb-2 text-slate-400" />
                <p className="text-xs font-bold text-slate-700 dark:text-[#E3E3E3]">Mini CMS Locked</p>
                <p className="text-[10px] text-slate-400 dark:text-[#C4C7C5] mt-1">Upgrade to Pro Plan to customize info banners for your dashboard.</p>
              </div>
            )}
          </Card>
        )}

      </div>

      {/* RIGHT COLUMN: Real-time Live Customer Preview Card (Matches BusinessDetail view layout) */}
      <div className="lg:col-span-1">
        <div className="sticky top-[100px] space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Sparkles size={16} className="text-amber-500" />
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-[#C4C7C5]">
              {locale === 'id' ? 'LIVE PRATINJAU PELANGGAN' : 'LIVE CUSTOMER CARD PREVIEW'}
            </span>
          </div>

          <Card className="bg-white dark:bg-[#1E1F20] rounded-[28px] overflow-hidden shadow-md border border-gray-100 dark:border-[#444746] transition-all">
            {/* Visual Store Banner */}
            <div className="w-full h-40 bg-slate-100 dark:bg-slate-800 relative flex items-center justify-center overflow-hidden">
              <img 
                src={biz.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"} 
                alt={shopName} 
                className="w-full h-full object-cover opacity-85"
                onError={(e) => { e.currentTarget.src = `https://loremflickr.com/600/300/business?lock=${biz.id.replace(/\D/g, '')}`; }}
              />
              <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm text-white px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">
                {biz.category}
              </div>
            </div>

            {/* Branding details */}
            <div className="p-5 space-y-4">
              <div>
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-extrabold text-[20px] text-slate-900 dark:text-white leading-tight truncate">
                    {shopName || (locale === 'id' ? 'Nama Toko Anda' : 'Your Shop Name')}
                  </h4>
                  <button type="button" className="text-gray-400 dark:text-slate-500 hover:text-red-500">
                    <Heart size={18} />
                  </button>
                </div>
                
                <div className="flex items-center gap-3.5 text-xs text-gray-500 dark:text-[#C4C7C5] font-semibold mt-1">
                  <div className="flex items-center gap-0.5 text-yellow-500">
                    <Star size={14} className="fill-yellow-500 text-yellow-500" />
                    <span>4.9</span>
                  </div>
                  <span className="text-slate-300 dark:text-slate-600">•</span>
                  <div className="flex items-center gap-1 truncate max-w-[150px]">
                    <MapPin size={13} className="shrink-0" />
                    <span className="truncate">{shopAddress || (locale === 'id' ? 'Alamat belum diatur' : 'No address set')}</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-[12.5px] text-slate-600 dark:text-[#C4C7C5] leading-relaxed italic">
                "{shopDesc || (locale === 'id' ? 'Silakan tambahkan deskripsi profil bisnis Anda...' : 'Please add a profile description for your store...')}"
              </p>

              {/* Wait Info Stats */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-[#131314]/40 p-3 rounded-2xl border border-slate-100 dark:border-[#303134]">
                <div>
                  <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 block uppercase">Estimated Wait</span>
                  <span className="text-lg font-black text-slate-800 dark:text-slate-200 mt-0.5 block flex items-center gap-1">
                    <Clock size={14} className="text-blue-500" /> 15m
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 block uppercase">People Waiting</span>
                  <span className="text-lg font-black text-slate-800 dark:text-slate-200 mt-0.5 block">0 guests</span>
                </div>
              </div>

              {/* Notice Area */}
              <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-[11.5px] text-amber-600 dark:text-amber-400 font-semibold leading-relaxed">
                <span className="font-bold block text-[10px] text-amber-500 uppercase tracking-wider mb-0.5">Notice / Catatan Kunjungan:</span>
                {shopNotes || (locale === 'id' ? 'Tidak ada catatan kunjungan saat ini.' : 'No notices active at the moment.')}
              </div>

              {/* Join Button themed with chosen accentColor */}
              <button 
                type="button"
                className="w-full h-11 rounded-2xl text-white font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md active:scale-95"
                style={{ backgroundColor: accentColor || '#A8C7FA', color: accentColor === '#A8C7FA' ? '#131314' : '#ffffff' }}
              >
                <span>{locale === 'id' ? 'Bergabung Antrean' : 'Join Queue'}</span>
                <span>→</span>
              </button>
            </div>
          </Card>
        </div>
      </div>

    </div>
  );
}
