import { Heart, MapPin, Clock, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyState } from '../components/ui/Base';
import { getBusinessReviewStats } from '../lib/utils';
import type { Business } from '../types';
import { useI18n } from '../lib/useI18n';

interface FavoritesPageProps {
  onSelectBusiness: (business: Business) => void;
  onBack: () => void;
}

export function FavoritesPage({ onSelectBusiness, onBack }: FavoritesPageProps) {
  const { businesses, favorites, toggleFavorite } = useApp();
  const { tr, locale } = useI18n();
  
  const favoritedBusinesses = businesses.filter(biz => favorites.includes(biz.id));

  return (
    <div className="w-full max-w-[1200px] mx-auto pb-12 text-black dark:text-[#E3E3E3]">
      <h1 className="text-[24px] sm:text-[32px] font-bold tracking-tight mb-6 sm:mb-8">{tr('favorites.title')}</h1>

      {favoritedBusinesses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {favoritedBusinesses.map((biz) => (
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
                <div className="absolute top-3 left-3 bg-white dark:bg-[#131314] px-2 py-1 rounded-full flex items-center gap-1 text-[12px] font-bold text-gray-800 dark:text-[#E3E3E3] shadow-sm">
                  <Star size={12} className="fill-yellow-400 text-yellow-400" />
                  {(() => {
                    const { avg, count } = getBusinessReviewStats(biz);
                    return count > 0 ? avg.toFixed(1) : '—';
                  })()}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(biz.id);
                  }}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center bg-white/80 dark:bg-[#131314]/80 backdrop-blur-md text-red-500 dark:text-red-400 shadow-md transition-all active:scale-90"
                >
                  <Heart size={16} fill="currentColor" />
                </button>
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
        <div className="py-12">
          <EmptyState 
            icon={Heart}
            title={tr('favorites.emptyTitle')}
            description={tr('favorites.emptyDesc')}
            action={
              <button 
                onClick={onBack}
                className="bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] px-6 py-3 rounded-xl font-bold text-[14px] mt-4 hover:bg-gray-800 dark:hover:bg-[#8AB4F8]"
              >
                {tr('favorites.continueExploring')}
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
