import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Search as SearchIcon, X } from 'lucide-react';
import type { Business } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useI18n } from '../lib/useI18n';
import { categoryTranslations } from '../lib/localizeBusiness';

interface SearchPageProps {
  onSelectBusiness: (business: Business) => void;
}

export function SearchPage({ onSelectBusiness }: SearchPageProps) {
  const { businesses } = useApp();
  const { tr, locale } = useI18n();
  const [query, setQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<{ id: string, imageUrl: string, business: Business, isReel?: boolean } | null>(null);
  const [expandedDesc, setExpandedDesc] = useState(false);

  const openBusinessDetail = (business: Business) => {
    setSelectedPost(null);
    setExpandedDesc(false);
    onSelectBusiness(business);
  };

  // Generate some mock posts based on businesses to simulate IG FYP
  const posts = React.useMemo(() => {
    let mockPosts: { id: string, imageUrl: string, business: Business, isReel?: boolean }[] = [];
    
    // We'll give each business a few random images related to their category
    businesses.forEach((biz, bIdx) => {
      // Main business image
      mockPosts.push({
        id: `post-${biz.id}-main`,
        imageUrl: biz.imageUrl,
        business: biz,
        isReel: bIdx % 3 === 0 // Make every 3rd business's main photo a "reel" (taller)
      });

      // Add a couple of extra generic category images for more grid content
      let categoryQueries: string[] = [];
      if (biz.category === 'Food') categoryQueries = ['coffee', 'cafe', 'pastry', 'restaurant', 'dessert', 'meal'];
      else if (biz.category === 'Services') categoryQueries = ['tech', 'laptop', 'repair', 'office', 'meeting'];
      else if (biz.category === 'Health') categoryQueries = ['skincare', 'spa', 'massage', 'wellness', 'yoga'];
      else if (biz.category === 'Automotive') categoryQueries = ['car', 'mechanic', 'auto', 'engine', 'driving'];
      else if (biz.category === 'Fashion') categoryQueries = ['style', 'clothing', 'model', 'fashion', 'boutique'];
      else if (biz.category === 'Lifestyle') categoryQueries = ['fitness', 'gym', 'workout', 'health', 'active'];
      else if (biz.category === 'Entertainment') categoryQueries = ['gaming', 'music', 'concert', 'entertainment', 'play'];
      else categoryQueries = ['business', 'shop', 'store', 'retail'];

      categoryQueries.forEach((q, idx) => {
            // Create 2 posts per query to pad out FYP
        [1, 2].forEach(num => {
          mockPosts.push({
            id: `post-${biz.id}-${idx}-${num}`,
            imageUrl: `https://loremflickr.com/400/400/${q}?lock=${biz.id.replace(/\D/g, '')}${idx}${num}`,
            business: biz,
            isReel: (bIdx + idx + num) % 4 === 0 // Make some random ones tall
          });
        });
      });
    });

    // Shuffle
    return mockPosts.sort(() => 0.5 - Math.random());
  }, [businesses]);

  const filteredPosts = posts.filter(post => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return true;

    const searchableText = [
      post.business.name,
      post.business.category,
      post.business.description,
      post.business.address,
      ...(post.business.services ?? []).flatMap(service => [service.name, service.description ?? '', service.instructions ?? '']),
    ].join(' ').toLowerCase();

    return searchableText.includes(normalizedQuery);
  });

  return (
    <div className="pb-8 space-y-0.5 -mx-4">
      <div className="mb-2 px-4">
        <div className="relative relative-z-40">
          <SearchIcon size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#C4C7C5] z-10" />
          <input 
            type="text" 
            placeholder={tr('search.placeholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full h-[54px] bg-slate-100 dark:bg-[#282A2C] border border-slate-200/80 dark:border-[#444746] shadow-sm rounded-[16px] pl-12 pr-4 text-[17px] text-slate-800 dark:text-[#E3E3E3] focus:bg-white dark:focus:bg-[#282A2C] focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-[#A8C7FA]/20 transition-all placeholder:text-slate-400 dark:placeholder:text-[#C4C7C5]"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-0.5 auto-rows-[130px]">
        {filteredPosts.map((post) => (
          <div 
            key={post.id} 
            className={cn(
              "relative cursor-pointer group bg-slate-200 dark:bg-[#1E1F20] overflow-hidden",
              post.isReel ? "row-span-2" : "row-span-1"
            )}
            onClick={() => {
              setSelectedPost(post);
              setExpandedDesc(false);
            }}
          >
            <img 
              src={post.imageUrl} 
              alt={post.business.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              onError={(e) => {
                e.currentTarget.src = `https://loremflickr.com/400/400/${post.business.category.toLowerCase() || 'business'}?lock=${post.id.replace(/\D/g, '') || '1'}`;
              }}
            />
          </div>
        ))}
      </div>

      {/* Post Modal */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white/95 dark:bg-[#131314]/95 backdrop-blur-xl flex flex-col"
          >
            <div className="flex items-center justify-between p-4 pt-12 absolute top-0 w-full z-10 bg-gradient-to-b from-black/20 dark:from-black/50 to-transparent">
              <button 
                onClick={() => setSelectedPost(null)}
                className="w-10 h-10 rounded-full bg-slate-200/80 dark:bg-black/40 flex items-center justify-center text-slate-800 dark:text-white backdrop-blur-md border border-slate-300/40 dark:border-white/10"
              >
                <X size={24} />
              </button>
            </div>

            <div 
              onClick={() => openBusinessDetail(selectedPost.business)}
              className="flex-1 overflow-hidden relative flex items-center justify-center bg-slate-100 dark:bg-[#131314] cursor-pointer group"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openBusinessDetail(selectedPost.business);
              }}
              aria-label={`Buka profil ${selectedPost.business.name}`}
            >
               <img 
                 src={selectedPost.imageUrl} 
                 alt={selectedPost.business.name}
                 className={cn(
                   "w-full object-contain max-h-[85vh]",
                   selectedPost.isReel ? "h-full object-cover" : ""
                 )}
                 onError={(e) => {
                   e.currentTarget.src = `https://loremflickr.com/800/800/${selectedPost.business.category.toLowerCase() || 'business'}?lock=${selectedPost.id.replace(/\D/g, '') || '1'}`;
                 }}
               />
               <div className="absolute top-20 right-5 rounded-full bg-black/45 px-3 py-1.5 text-[12px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 backdrop-blur-md">
                 {tr('search.visitProfile')}
               </div>
            </div>

            <div className="absolute bottom-0 w-full p-6 safe-area-pb bg-gradient-to-t from-white via-white/95 dark:from-[#131314] dark:via-[#131314]/95 to-transparent pt-20">
              <div 
                className="flex items-center gap-3 cursor-pointer group mb-3"
                onClick={() => openBusinessDetail(selectedPost.business)}
              >
                <div className="w-10 h-10 rounded-full border border-slate-200 dark:border-white/20 p-0.5 shrink-0 overflow-hidden">
                  <img 
                    src={selectedPost.business.imageUrl} 
                    alt={selectedPost.business.name} 
                    className="w-full h-full object-cover rounded-full" 
                    onError={(e) => { e.currentTarget.src = `https://loremflickr.com/100/100/business?lock=${selectedPost.business.id.replace(/\D/g, '') || '1'}`; }}
                  />
                </div>
                <div className="flex-1">
                  <h3 className="text-slate-900 dark:text-white font-bold text-[15px] flex items-center gap-2 group-hover:text-blue-600 dark:group-hover:text-[#A8C7FA] transition-colors">
                    {selectedPost.business.name}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openBusinessDetail(selectedPost.business);
                      }}
                      className="text-[10px] bg-blue-100/70 text-blue-600 dark:bg-[#A8C7FA]/20 dark:text-[#A8C7FA] px-2 py-0.5 rounded-full font-semibold hover:bg-blue-200 dark:hover:bg-[#A8C7FA]/30 transition-colors"
                    >
                      {tr('search.visitProfile')}
                    </button>
                  </h3>
                  <p className="text-slate-500 dark:text-white/70 text-[12px]">
                    {categoryTranslations[locale]?.[selectedPost.business.category] ?? selectedPost.business.category}
                  </p>
                </div>
              </div>

              <div 
                onClick={() => openBusinessDetail(selectedPost.business)}
                className="text-[14px] text-slate-800 dark:text-white/90 leading-snug cursor-pointer hover:text-blue-600 dark:hover:text-[#A8C7FA] transition-colors"
              >
                <span className="font-bold mr-2 text-slate-900 dark:text-white">{selectedPost.business.name}</span>
                {expandedDesc || selectedPost.business.description.length <= 80 
                  ? selectedPost.business.description 
                  : `${selectedPost.business.description.substring(0, 80)}...`}
                
                {selectedPost.business.description.length > 80 && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); setExpandedDesc(!expandedDesc); }}
                    className="ml-1 text-slate-400 dark:text-white/50 font-medium hover:text-slate-800 dark:hover:text-white"
                  >
                    {expandedDesc ? tr('search.less') : tr('search.more')}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
