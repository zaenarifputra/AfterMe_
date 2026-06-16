import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Business } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatTime(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function getBusinessReviewStats(business: Business): { avg: number; count: number } {
  const allReviews = business.services.flatMap(s => s.reviews ?? []);
  if (allReviews.length === 0) return { avg: 0, count: 0 };
  const sum = allReviews.reduce((acc, r) => acc + r.rating, 0);
  return { avg: Math.round((sum / allReviews.length) * 10) / 10, count: allReviews.length };
}
