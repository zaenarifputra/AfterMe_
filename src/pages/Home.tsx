import { useState } from 'react';
import { MapPin, Clock, Star, Ghost } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../lib/useI18n';
import { EmptyState } from '../components/ui/Base';
import { getBusinessReviewStats } from '../lib/utils';
import type { Business } from '../types';

interface HomeProps {
  onSelectBusiness: (business: Business) => void;
  onSetView: (view: any) => void;
  initialCategory?: string;
}

export function Home({ onSelectBusiness }: HomeProps) {
  const { businesses } = useApp();
  const { tr, t, locale } = useI18n();
  const [activeCategory, setActiveCategory] = useState<string>(t.home.categories[0]);
  
  const categories = t.home.categories;
  
  const filteredBusinesses = businesses.filter(biz => {
    const isAll = activeCategory === t.home.categories[0];
    
    // Category mapping matching for locale translation fallback
    if (isAll) return true;
    
    const catMap: Record<string,string> = {
      'Makanan':'Food','Kesehatan':'Health','Layanan':'Services',
      'Otomotif':'Automotive','Gaya Hidup':'Lifestyle','Hiburan':'Entertainment'
    };
    const engCat = catMap[activeCategory] ?? activeCategory;
    return biz.category === engCat;
  });

  return (
    <div className="space-y-8 sm:space-y-12 pb-8 sm:pb-12 w-full flex flex-col items-center">
      {/* Hero Section */}
      <div className="text-center max-w-2xl mx-auto pt-4 sm:pt-8">
        <h1 className="text-[32px] sm:text-[48px] md:text-[56px] font-bold tracking-tight leading-[1.1] text-black dark:text-[#E3E3E3] mb-3 sm:mb-4">
          {locale === 'id' ? (
            <>Lewati antrean.<br />Tiba tepat waktu.</>
          ) : (
            <>Skip the wait.<br />Arrive on time.</>
          )}
        </h1>
        <p className="text-gray-500 dark:text-[#C4C7C5] text-[16px] sm:text-[18px] leading-relaxed mb-8 px-4">
          {locale === 'id' 
            ? "Temukan antrean tercepat di dekat Anda dan bergabunglah dari mana saja. Selamat datang di masa depan antrian."
            : "Find the fastest queue near you and join from anywhere. Welcome to the future of waiting."}
        </p>

        {/* Categories / Filters */}
        <div className="flex flex-wrap justify-center gap-2 px-4">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2 rounded-full text-[14px] font-medium whitespace-nowrap transition-all border ${
                activeCategory === cat 
                  ? "bg-black text-white border-black dark:bg-[#A8C7FA] dark:text-[#131314] dark:border-[#A8C7FA]" 
                  : "bg-white text-gray-600 border-gray-200 hover:border-gray-300 dark:bg-[#1E1F20] dark:text-[#C4C7C5] dark:border-[#444746] dark:hover:border-[#C4C7C5]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid List */}
      <div className="w-full">
        {filteredBusinesses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredBusinesses.map((biz) => (
              <div 
                key={biz.id} 
                className="bg-white dark:bg-[#1E1F20] rounded-2xl overflow-hidden shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-gray-100 dark:border-[#444746] flex flex-col transition-transform hover:-translate-y-1"
              >
                <div className="relative h-[180px]">
                  <img 
                    src={biz.imageUrl} 
                    alt={biz.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.src = `https://loremflickr.com/800/600/business?lock=${biz.id.replace(/\D/g, '') || '1'}`; }}
                  />
                  <div className="absolute top-3 right-3 bg-white dark:bg-[#131314] px-2 py-1 rounded-full flex items-center gap-1 text-[12px] font-bold text-gray-800 dark:text-[#E3E3E3] shadow-sm">
                    <Star size={12} className="fill-yellow-400 text-yellow-400" />
                    {(() => {
                      const { avg, count } = getBusinessReviewStats(biz);
                      return count > 0 ? avg.toFixed(1) : '—';
                    })()}
                  </div>
                </div>
                
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="text-[16px] font-bold text-gray-900 dark:text-[#E3E3E3] mb-1 leading-tight">{biz.name}</h3>
                  <div className="flex items-start gap-1 text-gray-500 dark:text-[#C4C7C5] mb-4">
                    <MapPin size={12} className="shrink-0 mt-0.5" />
                    <p className="text-[12px] line-clamp-1">{biz.address}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 mb-4 bg-gray-50 dark:bg-[#131314] rounded-xl p-3 border border-transparent dark:border-[#444746]">
                    <div>
                      <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400 mb-0.5">
                        <Clock size={12} />
                        <span className="text-[10px] font-semibold">{tr('queue.estTime')}</span>
                      </div>
                      <p className="text-[16px] font-bold leading-none text-black dark:text-[#E3E3E3]">
                        {biz.totalWaiting * biz.avgWaitTimePerPerson} <span className="text-[12px] font-medium text-gray-500 dark:text-[#C4C7C5]">{locale === 'id' ? 'menit' : 'min'}</span>
                      </p>
                    </div>
                    <div className="border-l border-gray-200 dark:border-[#444746] pl-3">
                      <div className="flex items-center gap-1 text-gray-500 dark:text-[#C4C7C5] mb-0.5">
                        <span className="text-[10px] font-semibold">{locale === 'id' ? 'Menunggu' : 'Waiting'}</span>
                      </div>
                      <p className="text-[16px] font-bold leading-none text-black dark:text-[#E3E3E3]">
                        {biz.totalWaiting} <span className="text-[12px] font-medium text-gray-500 dark:text-[#C4C7C5]">{locale === 'id' ? 'orang' : 'people'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto pt-2">
                    <button 
                      onClick={() => onSelectBusiness(biz)}
                      className="w-full py-3 bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] text-[14px] font-bold rounded-xl hover:bg-gray-800 dark:hover:bg-[#8AB4F8] transition-colors"
                    >
                      {locale === 'id' ? 'Lihat Lebih Lengkap' : 'View Details'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full py-12">
            <EmptyState 
              icon={Ghost}
              title={locale === 'id' ? 'Tidak ada bisnis ditemukan' : 'No businesses found'}
              description={locale === 'id' ? 'Coba pilih kategori yang berbeda.' : 'Try selecting a different category.'}
            />
          </div>
        )}
      </div>
    </div>
  );
}
