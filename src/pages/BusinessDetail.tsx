import { useState, useMemo } from 'react';
import { ChevronLeft, Star, MapPin, Heart, MessageCircle, Send } from 'lucide-react';
import type { Business, Review } from '../types';
import { useApp } from '../context/AppContext';
import { useI18n } from '../lib/useI18n';
import { getBusinessReviewStats } from '../lib/utils';
import { getAuthHeaders } from '../lib/authHeaders';

interface BusinessDetailProps {
  business: Business;
  onBack: () => void;
  onJoined: () => void;
  onChat: () => void;
  showBack?: boolean;
}

export function BusinessDetail({ business, onBack, onJoined, onChat, showBack = true }: BusinessDetailProps) {
  const { joinQueue, favorites, toggleFavorite, ensureChatWelcome, refreshData } = useApp();
  const { tr, locale } = useI18n();
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewServiceId, setReviewServiceId] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const { avg: avgRating, count: reviewCount } = useMemo(() => getBusinessReviewStats(business), [business]);

  const allReviews = useMemo(() => {
    return business.services.flatMap(s => (s.reviews ?? []).map((r: Review) => ({ ...r, serviceName: s.name })));
  }, [business]);

  const handleSubmitReview = async () => {
    if (reviewRating < 1 || !reviewServiceId) return;
    setReviewSubmitting(true);
    setReviewSuccess(false);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/businesses/${business.id}/services/${reviewServiceId}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Failed to submit review');
        return;
      }
      setReviewRating(0);
      setReviewComment('');
      setReviewServiceId('');
      setReviewSuccess(true);
      await refreshData();
    } catch {
      alert('Network error');
    } finally {
      setReviewSubmitting(false);
    }
  };
  
  const isFavorited = favorites.includes(business.id);

  const toggleService = (id: string) => {
    setSelectedServices(prev => 
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  const handleJoin = async () => {
    if (selectedServices.length === 0) return;
    await joinQueue(business.id, selectedServices, {});
    onJoined();
  };

  const estWait = business.totalWaiting * business.avgWaitTimePerPerson;

  return (
    <div className="w-full max-w-[1200px] mx-auto pb-12 text-black dark:text-[#E3E3E3]">
      {/* Back Button */}
      {showBack && (
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-medium text-gray-500 dark:text-[#C4C7C5] hover:text-black dark:hover:text-[#E3E3E3] transition-colors mb-6"
        >
          <ChevronLeft size={16} /> {tr('detail.back')}
        </button>
      )}

      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
        {/* Left Column */}
        <div className="flex-1 space-y-6 lg:space-y-8">
          {/* Main Image */}
          <div className="w-full h-[200px] sm:h-[260px] lg:h-[320px] rounded-[24px] sm:rounded-[32px] overflow-hidden">
            <img 
              src={business.imageUrl} 
              alt={business.name} 
              className="w-full h-full object-cover"
              onError={(e) => { e.currentTarget.src = `https://loremflickr.com/800/600/business?lock=${business.id.replace(/\D/g, '')}`; }}
            />
          </div>

          {/* Header Info */}
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start gap-3 mb-3">
              <h1 className="text-[24px] sm:text-[32px] font-bold tracking-tight">{business.name}</h1>
              <div className="flex gap-2">
                <button 
                  onClick={() => toggleFavorite(business.id)}
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                    isFavorited 
                      ? 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-900/50 text-red-500 dark:text-red-400' 
                      : 'border-gray-200 dark:border-[#444746] text-gray-500 dark:text-[#C4C7C5] hover:bg-gray-50 dark:hover:bg-[#282A2C] hover:text-red-500 dark:hover:text-red-400'
                  }`}
                >
                  <Heart size={20} fill={isFavorited ? "currentColor" : "none"} />
                </button>
                <button 
                  onClick={() => {
                    void ensureChatWelcome(business.id);
                    onChat();
                  }}
                  className="w-10 h-10 rounded-full border border-gray-200 dark:border-[#444746] flex items-center justify-center text-gray-500 dark:text-[#C4C7C5] hover:bg-gray-50 dark:hover:bg-[#282A2C] hover:text-blue-500 dark:hover:text-[#A8C7FA] transition-colors"
                >
                  <MessageCircle size={20} />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm text-gray-500 font-medium mb-4 sm:mb-6">
              <div className="flex items-center gap-1.5 text-yellow-500 font-bold">
                <Star size={16} className="fill-yellow-500" />
                {reviewCount > 0
                  ? `${avgRating.toFixed(1)} (${reviewCount} ${locale === 'id' ? 'ulasan' : 'reviews'})`
                  : (locale === 'id' ? 'Belum ada ulasan' : 'No reviews yet')}
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin size={16} /> {business.address}
              </div>
            </div>
            <p className="text-[14px] sm:text-[16px] text-gray-600 dark:text-[#C4C7C5] leading-relaxed">
              {business.description}
            </p>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 sm:gap-4">
            <div className="flex-1 min-w-[120px] sm:min-w-[140px] bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-2xl p-4 sm:p-5">
              <div className="text-blue-600 dark:text-blue-400 text-xs font-bold mb-1 flex items-center gap-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                {tr('queue.estTime')}
              </div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {estWait} <span className="text-sm font-medium">{locale === 'id' ? 'menit' : 'min'}</span>
              </div>
            </div>
            
            <div className="flex-1 min-w-[120px] sm:min-w-[140px] bg-gray-50 dark:bg-[#1E1F20] border border-gray-100 dark:border-[#444746] rounded-2xl p-4 sm:p-5">
              <div className="text-gray-500 dark:text-[#C4C7C5] text-xs font-bold mb-1 flex items-center gap-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                {locale === 'id' ? 'Menunggu' : 'Waiting'}
              </div>
              <div className="text-2xl font-bold text-black dark:text-[#E3E3E3]">
                {business.totalWaiting} <span className="text-sm font-medium text-gray-500 dark:text-[#C4C7C5]">{locale === 'id' ? 'orang' : 'people'}</span>
              </div>
            </div>

            <div className="flex-1 min-w-[120px] sm:min-w-[140px] bg-gray-50 dark:bg-[#1E1F20] border border-gray-100 dark:border-[#444746] rounded-2xl p-4 sm:p-5">
              <div className="text-gray-500 dark:text-[#C4C7C5] text-xs font-bold mb-1">Status</div>
              <div className="flex items-center gap-2 mt-2">
                <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
                <span className="text-base font-bold text-green-600 dark:text-green-400">{locale === 'id' ? 'Cepat' : 'Fast'}</span>
              </div>
            </div>
          </div>

          {/* How it works */}
          <div>
            <h2 className="text-[20px] font-bold mb-6">{tr('detail.howItWorks')}</h2>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] flex items-center justify-center font-bold shrink-0">1</div>
                <div>
                  <h3 className="font-bold mb-1">{tr('detail.selectServices')}</h3>
                  <p className="text-sm text-gray-500 dark:text-[#C4C7C5]">
                    {locale === 'id' ? 'Pilih apa yang Anda butuhkan dari menu.' : 'Choose what you need from the menu.'}
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] flex items-center justify-center font-bold shrink-0">2</div>
                <div>
                  <h3 className="font-bold mb-1">{locale === 'id' ? 'Bergabung Antrian' : 'Join Queue'}</h3>
                  <p className="text-sm text-gray-500 dark:text-[#C4C7C5]">
                    {locale === 'id' ? 'Dapatkan nomor antrian virtual Anda secara instan.' : 'Get your virtual queue number instantly.'}
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] flex items-center justify-center font-bold shrink-0">3</div>
                <div>
                  <h3 className="font-bold mb-1">{locale === 'id' ? 'Tunggu di Mana Saja' : 'Wait Anywhere'}</h3>
                  <p className="text-sm text-gray-500 dark:text-[#C4C7C5]">
                    {locale === 'id' ? 'Kami akan memberi tahu Anda ketika hampir giliran Anda.' : "We'll notify you when it's almost your turn."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Gallery */}
          {business.images && business.images.length > 0 && (
            <div>
              <h2 className="text-[20px] font-bold mb-4">{locale === 'id' ? 'Galeri' : 'Gallery'}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {business.images.slice(0, 3).map((img, idx) => (
                  <div key={idx} className="aspect-square rounded-2xl overflow-hidden">
                    <img 
                      src={img} 
                      alt="Gallery" 
                      className="w-full h-full object-cover" 
                      onError={(e) => {
                        e.currentTarget.src = `https://loremflickr.com/400/400/${business.category.toLowerCase() || 'business'}?lock=${idx + 1}&sig=${business.id}`;
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews Section */}
          <div>
            <h2 className="text-[20px] font-bold mb-4">{locale === 'id' ? 'Ulasan Pelanggan' : 'Customer Reviews'}</h2>

            {/* Existing Reviews */}
            {allReviews.length > 0 ? (
              <div className="space-y-3 mb-6">
                {allReviews.slice(0, 5).map((review) => (
                  <div key={review.id} className="p-4 rounded-2xl border border-gray-100 dark:border-[#444746] bg-gray-50/50 dark:bg-[#1E1F20]/60">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-xs">
                          {review.userName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold">{review.userName}</p>
                          <p className="text-[10px] text-gray-400">{review.serviceName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }, (_, i) => (
                          <Star key={i} size={12} className={i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 dark:text-gray-600'} />
                        ))}
                      </div>
                    </div>
                    {review.comment && <p className="text-sm text-gray-600 dark:text-[#C4C7C5]">{review.comment}</p>}
                  </div>
                ))}
                {allReviews.length > 5 && (
                  <p className="text-xs text-gray-400 text-center">+{allReviews.length - 5} {locale === 'id' ? 'ulasan lainnya' : 'more reviews'}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400 dark:text-[#C4C7C5] mb-6">{locale === 'id' ? 'Belum ada ulasan. Jadilah yang pertama!' : 'No reviews yet. Be the first!'}</p>
            )}

            {/* Submit Review Form */}
            <div className="p-5 rounded-2xl border border-gray-100 dark:border-[#444746] bg-white dark:bg-[#1E1F20]">
              <h3 className="text-sm font-bold mb-4">{locale === 'id' ? 'Tulis Ulasan' : 'Write a Review'}</h3>
              
              {/* Star Rating */}
              <div className="flex items-center gap-1 mb-3">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    onClick={() => setReviewRating(n)}
                    className="p-0.5 transition-transform hover:scale-110"
                  >
                    <Star size={24} className={n <= reviewRating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 dark:text-gray-600'} />
                  </button>
                ))}
                {reviewRating > 0 && <span className="ml-2 text-sm font-bold text-yellow-500">{reviewRating}/5</span>}
              </div>

              {/* Service selector */}
              <select
                value={reviewServiceId}
                onChange={e => setReviewServiceId(e.target.value)}
                className="w-full h-10 px-3 mb-3 bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] rounded-xl text-sm font-semibold outline-none"
              >
                <option value="">{locale === 'id' ? 'Pilih layanan...' : 'Select service...'}</option>
                {business.services.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>

              {/* Comment */}
              <textarea
                value={reviewComment}
                onChange={e => setReviewComment(e.target.value)}
                rows={2}
                placeholder={locale === 'id' ? 'Tulis komentar (opsional)...' : 'Write a comment (optional)...'}
                className="w-full p-3 mb-3 bg-gray-50 dark:bg-[#131314] border border-gray-200 dark:border-[#444746] rounded-xl text-sm outline-none resize-none"
              />

              <button
                onClick={handleSubmitReview}
                disabled={reviewSubmitting || reviewRating < 1 || !reviewServiceId}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] text-sm font-bold transition-all hover:bg-gray-800 dark:hover:bg-[#8AB4F8] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send size={14} />
                {reviewSubmitting ? (locale === 'id' ? 'Mengirim...' : 'Submitting...') : (locale === 'id' ? 'Kirim Ulasan' : 'Submit Review')}
              </button>
              {reviewSuccess && (
                <p className="mt-2 text-xs font-bold text-green-500 animate-pulse">
                  ✓ {locale === 'id' ? 'Ulasan berhasil dikirim!' : 'Review submitted successfully!'}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (Sticky) */}
        <div className="w-full lg:w-[380px] shrink-0">
          <div className="lg:sticky lg:top-[100px] bg-white dark:bg-[#1E1F20] rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.08)] border border-gray-100 dark:border-[#444746]">
            <h2 className="text-[18px] font-bold mb-6">{locale === 'id' ? 'Bergabung Antrian' : 'Join Queue'}</h2>
            
            {/* Wait Card */}
            <div className="border border-gray-200 dark:border-[#444746] rounded-2xl p-5 mb-8">
              <p className="text-sm font-medium text-gray-500 dark:text-[#C4C7C5] mb-1">{locale === 'id' ? 'Estimasi Waktu Tunggu' : 'Estimated Wait'}</p>
              <div className="text-[32px] font-bold leading-none">
                {estWait} <span className="text-lg font-medium text-black dark:text-[#E3E3E3]">{locale === 'id' ? 'menit' : 'mins'}</span>
              </div>
            </div>

            <h3 className="text-[15px] font-bold mb-4">{tr('detail.selectServices')}</h3>
            
            <div className="space-y-3 mb-8">
              {business.services.map((service) => (
                <label 
                  key={service.id} 
                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    selectedServices.includes(service.id) ? 'border-black dark:border-[#A8C7FA] bg-gray-50 dark:bg-[#282A2C]' : 'border-gray-100 dark:border-[#444746] hover:border-gray-200 dark:hover:border-[#C4C7C5]'
                  }`}
                >
                  <div className="pt-0.5">
                    <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                      selectedServices.includes(service.id) ? 'bg-black dark:bg-[#A8C7FA] border-black dark:border-[#A8C7FA] text-white dark:text-[#131314]' : 'border-gray-300 dark:border-[#C4C7C5]'
                    }`}>
                      {selectedServices.includes(service.id) && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                    </div>
                    <input 
                      type="checkbox" 
                      className="hidden" 
                      checked={selectedServices.includes(service.id)}
                      onChange={() => toggleService(service.id)}
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-semibold text-sm leading-tight">{service.name}</h4>
                      <span className="text-sm font-bold ml-2 shrink-0">{service.price === 0 ? tr('detail.free') : `Rp${service.price.toLocaleString('id-ID')}`}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-[#C4C7C5]">{service.duration} {locale === 'id' ? 'menit' : 'mins'}</p>
                  </div>
                </label>
              ))}
            </div>

            <button 
              onClick={handleJoin}
              disabled={selectedServices.length === 0}
              className={`w-full py-4 rounded-xl font-bold text-[15px] transition-all flex justify-center items-center gap-2 ${
                selectedServices.length > 0 
                  ? 'bg-black dark:bg-[#A8C7FA] text-white dark:text-[#131314] hover:bg-gray-800 dark:hover:bg-[#8AB4F8] shadow-md' 
                  : 'bg-gray-100 dark:bg-[#282A2C] text-gray-400 dark:text-[#8E8E93] cursor-not-allowed'
              }`}
            >
              {locale === 'id' ? 'Bergabung Antrian' : 'Join Queue'} <span>→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
