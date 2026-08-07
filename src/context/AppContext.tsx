import React, { createContext, useCallback, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import type { Appointment, Business, Message, QueueItem, ServicePayload, User, UserPreferences } from '../types';
import type { Locale } from '../lib/i18n';
import { getLocalizedBusiness } from '../lib/localizeBusiness';
import { supabase } from '../lib/supabase';
import { getAuthHeaders } from '../lib/authHeaders';
import { sseManager } from '../lib/sseManager';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';

interface AppContextType {
  user: User | null;
  locale: Locale;
  setLocale: (l: Locale) => void;
  loginUser: (email: string, password: string) => Promise<{ error?: string }>;
  signupUser: (name: string, email: string, password: string) => Promise<{ error?: string; needsEmailConfirmation?: boolean; emailSendFailed?: boolean }>;
  resendEmailConfirmation: (email: string) => Promise<{ error?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  addBusiness: (business: Omit<Business, 'services' | 'currentNumber' | 'totalWaiting' | 'avgWaitTimePerPerson'>) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ error?: string }>;
  logoutUser: () => void;
  businesses: Business[];
  userQueues: QueueItem[];
  businessQueues: Record<string, QueueItem[]>;
  appointments: Appointment[];
  messages: Message[];
  favorites: string[];
  userPreferences: UserPreferences;
  loading: boolean;
  autoplayVideo: boolean;
  theme: 'light' | 'dark' | 'system';
  setTheme: (t: 'light' | 'dark' | 'system') => void;
  updateUserPreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  toggleAutoplayVideo: () => void;
  refreshData: () => Promise<void>;
  refreshQueues: () => Promise<void>;
  refreshMessages: () => Promise<void>;
  joinQueue: (businessId: string, serviceIds: string[], serviceNotes?: Record<string, string>) => Promise<void>;
  bookAppointment: (businessId: string, serviceIds: string[], date: string, time: string, serviceNotes?: Record<string, string>) => Promise<void>;
  cancelQueue: (queueId: string) => Promise<void>;
  callNext: (businessId: string) => Promise<void>;
  callSpecificQueue: (businessId: string, queueId: string) => Promise<void>;
  reorderQueues: (businessId: string, queueIds: string[]) => Promise<void>;
  updateQueueNumber: (queueId: string, newNumber: number) => Promise<void>;
  updateNotificationSettings: (businessId: string, settings: Partial<Business['notificationSettings']>) => Promise<void>;
  updateAppointmentStatus: (appointmentId: string, status: Appointment['status']) => Promise<void>;
  toggleBusinessStatus: (businessId: string, isOpen: boolean) => Promise<void>;
  sendMessage: (businessId: string, text: string, type?: 'chat' | 'notification', relatedId?: string) => Promise<void>;
  ensureChatWelcome: (businessId: string) => Promise<void>;
  deleteChatThread: (businessId: string) => Promise<void>;
  markMessageRead: (messageId: string) => Promise<void>;
  toggleFavorite: (businessId: string) => void;
  fetchSlots: (businessId: string) => Promise<{date: string, time: string, available: boolean}[]>;
  addServiceReview: (businessId: string, serviceId: string, rating: number, comment: string) => Promise<void>;
  updateBusinessProfile: (businessId: string, updates: Partial<Business>) => Promise<void>;
  addBusinessService: (businessId: string, service: ServicePayload) => Promise<void>;
  updateBusinessService: (serviceId: string, updates: Partial<ServicePayload>) => Promise<void>;
  deleteBusinessService: (serviceId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);
const afterMeSessionKey = 'afterme_auth_session_v1';
const authRequestTimeoutMs = 10000;
const profileSyncTimeoutMs = 3000;

const defaultUserPreferences: UserPreferences = {
  pushEnabled: true,
  emailEnabled: true,
  locationEnabled: true,
  publicProfile: false,
  autoplayVideo: true,
  theme: 'system',
  locale: 'en',
};

function mapSupabaseUser(authUser: SupabaseUser): User {
  const metadata = authUser.user_metadata ?? {};
  return {
    id: authUser.id,
    name: metadata.full_name || metadata.name || authUser.email?.split('@')[0] || 'User',
    email: authUser.email ?? '',
    role: (metadata.role as 'user' | 'owner') || 'user',
  };
}

function cacheAuthSession(session: Session | null) {
  try {
    if (!session) {
      localStorage.removeItem(afterMeSessionKey);
      return;
    }
    localStorage.setItem(afterMeSessionKey, JSON.stringify({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at,
    }));
  } catch (error) {
    console.warn('Unable to cache auth session:', error);
  }
}

function readCachedAuthSession() {
  try {
    const raw = localStorage.getItem(afterMeSessionKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { access_token?: string; refresh_token?: string };
    if (!parsed.access_token || !parsed.refresh_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readLegacySupabaseSession() {
  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!supabaseUrl) return null;
    const projectRef = new URL(supabaseUrl).hostname.split('.')[0];
    const raw = localStorage.getItem(`sb-${projectRef}-auth-token`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { access_token?: string; refresh_token?: string };
    if (!parsed.access_token || !parsed.refresh_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function withTimeout<T>(promise: PromiseLike<T>, message: string, timeoutMs = authRequestTimeoutMs): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  try {
    return await Promise.race<T>([promise as Promise<T>, timeoutPromise]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function isEmailNotConfirmedError(message?: string) {
  return /email not confirmed/i.test(message ?? '');
}

function normalizeAuthError(message?: string) {
  const rawMessage = message || 'Network error. Please try again.';
  if (isEmailNotConfirmedError(rawMessage)) {
    return 'Email belum dikonfirmasi. Buka email konfirmasi dari AfterMe/Supabase, atau kirim ulang tautannya.';
  }
  if (/error sending confirmation email|unable to send.*email|email.*failed/i.test(rawMessage)) {
    return 'Akun Anda sudah dibuat, tetapi email konfirmasi gagal dikirim. Silakan masuk dan klik "Kirim ulang email konfirmasi" di halaman login.';
  }
  if (/rate limit|too many requests|only request this after|over.*limit/i.test(rawMessage)) {
    return 'Terlalu banyak percobaan email dalam waktu singkat. Tunggu beberapa menit, lalu coba kirim ulang email konfirmasi.';
  }
  return rawMessage;
}

async function readArrayResponse<T>(response: Response, fallback: T[] = []): Promise<T[]> {
  const data = await response.json().catch(() => fallback);
  if (response.ok && Array.isArray(data)) return data;
  if (!response.ok) {
    console.warn('API returned a non-success response:', response.url, data);
  } else {
    console.warn('API returned a non-array response:', response.url, data);
  }
  return fallback;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [locale, setLocaleState] = useState<Locale>('en');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [userQueues, setUserQueues] = useState<QueueItem[]>([]);
  const [businessQueues, setBusinessQueues] = useState<Record<string, QueueItem[]>>({});
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [autoplayVideo, setAutoplayVideo] = useState(true);
  const [theme, setThemeState] = useState<'light' | 'dark' | 'system'>('system');
  const [userPreferences, setUserPreferences] = useState<UserPreferences>(defaultUserPreferences);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load persisted data from localStorage with error handling
    try {
      const storedFavs = localStorage.getItem('afterme_favorites');
      if (storedFavs) {
        try { setFavorites(JSON.parse(storedFavs)); } catch { /* ignore */ }
      }
      
      const storedLocale = localStorage.getItem('afterme_locale') as Locale | null;
      if (storedLocale === 'en' || storedLocale === 'id') {
        setLocaleState(storedLocale);
      }
      
      const storedAutoplay = localStorage.getItem('afterme_autoplay_video');
      if (storedAutoplay !== null) {
        setAutoplayVideo(storedAutoplay === 'true');
      }

      const storedTheme = localStorage.getItem('afterme_theme') as 'light' | 'dark' | 'system' | null;
      if (storedTheme) {
        setThemeState(storedTheme);
      }
    } catch (error) {
      console.error('Error loading from localStorage:', error);
    }
  }, []);

  const syncUserProfile = async (authUser: SupabaseUser) => {
    const appUser = mapSupabaseUser(authUser);
    const profile = {
      id: appUser.id,
      name: appUser.name,
      email: appUser.email.toLowerCase(),
    };

    try {
      const { error } = await withTimeout(
        Promise.resolve(supabase.from('users').upsert(profile, { onConflict: 'email' })),
        'Profile sync timed out.',
        profileSyncTimeoutMs
      );

      if (error) {
        console.warn('Unable to sync user profile by email:', error.message);
        const { error: fallbackError } = await withTimeout(
          Promise.resolve(supabase.from('users').upsert(profile, { onConflict: 'id' })),
          'Profile sync fallback timed out.',
          profileSyncTimeoutMs
        );
        if (fallbackError) {
          console.warn('Unable to sync user profile by id:', fallbackError.message);
        }
      }
    } catch (error: any) {
      console.warn('Profile sync skipped:', error?.message || error);
    }

    return { ...appUser, role: 'user' as const };
  };

  useEffect(() => {
    let mounted = true;
    let bootstrapping = true;

    const applySession = async (session: Session | null) => {
      cacheAuthSession(session);
      if (session?.user) {
        const appUser = mapSupabaseUser(session.user);
        if (mounted) setUser(appUser);
        void syncUserProfile(session.user);
      } else {
        if (mounted) setUser(null);
      }
    };

    const bootstrapAuth = async () => {
      try {
        let session: Session | null = null;
        const { data } = await supabase.auth.getSession();
        session = data.session ?? null;

        if (!session) {
          const cached = readCachedAuthSession() ?? readLegacySupabaseSession();
          if (cached) {
            const { data, error } = await supabase.auth.setSession({
              access_token: cached.access_token!,
              refresh_token: cached.refresh_token!,
            });
            if (error) {
              console.warn('Cached auth session restore failed:', error.message);
              cacheAuthSession(null);
            }
            session = data.session ?? null;
          }
        }

        if (mounted) await applySession(session);
      } finally {
        bootstrapping = false;
        if (mounted) setLoading(false);
      }
    };

    const { data: listener } = supabase.auth.onAuthStateChange(async (event: string, session: Session | null) => {
      if (!mounted) return;
      if (bootstrapping && event === 'INITIAL_SESSION') return;
      await applySession(session);
      if (mounted) setLoading(false);
    });

    void bootstrapAuth();

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const setTheme = (t: 'light' | 'dark' | 'system') => {
    setThemeState(t);
    localStorage.setItem('afterme_theme', t);
    void updateUserPreferences({ theme: t });
  };

  useEffect(() => {
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    localStorage.setItem('afterme_locale', l);
    void updateUserPreferences({ locale: l });
  };

  async function updateUserPreferences(updates: Partial<UserPreferences>) {
    setUserPreferences((prev: UserPreferences) => {
      const next = { ...prev, ...updates };
      if (updates.autoplayVideo !== undefined) localStorage.setItem('afterme_autoplay_video', String(updates.autoplayVideo));
      if (updates.theme) localStorage.setItem('afterme_theme', updates.theme);
      if (updates.locale) localStorage.setItem('afterme_locale', updates.locale);
      return next;
    });

    if (!user) return;
    try {
      const res = await fetch(`/api/users/${user.id}/preferences`, {
        method: 'PATCH',
        headers: await getAuthHeaders(),
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        const saved = await res.json();
        setUserPreferences(saved);
      }
    } catch (error) {
      console.error('Update user preferences failed', error);
    }
  }

  const loginUser = async (email: string, password: string): Promise<{ error?: string }> => {
    try {
      const { data, error } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: email.toLowerCase(),
          password,
        }),
        'Login terlalu lama. Periksa koneksi atau coba lagi.'
      );
      if (error) return { error: normalizeAuthError(error.message) };
      cacheAuthSession(data.session ?? null);
      if (data.user) {
        const appUser = await syncUserProfile(data.user);
        setUser(appUser);
      }
      return {};
    } catch (error: any) {
      return { error: error?.message || 'Network error. Please try again.' };
    }
  };

  const signupUser = async (name: string, email: string, password: string): Promise<{ error?: string; needsEmailConfirmation?: boolean; emailSendFailed?: boolean }> => {
    try {
      const normalizedEmail = email.toLowerCase();
      const { data, error } = await withTimeout(
        supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: name,
              name,
            },
            emailRedirectTo: window.location.origin,
          },
        }),
        'Pendaftaran terlalu lama. Periksa koneksi atau coba lagi.'
      );
      // If error but user was still created, treat as success (email send failure is non-critical)
      if (error) {
        const maybeUser = (data as any)?.user;
        if (maybeUser && maybeUser.identities && maybeUser.identities.length > 0) {
          // User created but confirmation email failed to send
          return { needsEmailConfirmation: true, emailSendFailed: true };
        }
        return { error: normalizeAuthError(error.message) };
      }
      if (data.user?.identities && data.user.identities.length === 0) {
        return { error: 'Email ini sudah terdaftar. Silakan masuk dengan email tersebut atau gunakan login Google.' };
      }
      cacheAuthSession(data.session ?? null);
      if (data.user && data.session) {
        const appUser = await syncUserProfile(data.user);
        setUser(appUser);
      }
      if (data.user && !data.session) {
        return { needsEmailConfirmation: true };
      }
      return {};
    } catch (error: any) {
      return { error: error?.message || 'Network error. Please try again.' };
    }
  };

  const resendEmailConfirmation = async (email: string): Promise<{ error?: string }> => {
    try {
      const { error } = await withTimeout<{ error: { message: string } | null }>(
        supabase.auth.resend({
          type: 'signup',
          email: email.toLowerCase(),
          options: {
            emailRedirectTo: window.location.origin,
          },
        }),
        'Kirim ulang konfirmasi terlalu lama. Periksa koneksi atau coba lagi.'
      );
      if (error) return { error: normalizeAuthError(error.message) };
      return {};
    } catch (error: any) {
      return { error: error?.message || 'Tidak bisa mengirim ulang email konfirmasi.' };
    }
  };

  const signInWithGoogle = async (): Promise<{ error?: string }> => {
    try {
      const { error } = await withTimeout<{ error: { message: string } | null }>(
        supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin,
            queryParams: {
              access_type: 'offline',
              prompt: 'consent',
            },
          },
        }),
        'Login Google terlalu lama. Periksa koneksi atau coba lagi.'
      );
      if (error) return { error: normalizeAuthError(error.message) };
      return {};
    } catch (error: any) {
      return { error: error?.message || 'Tidak bisa memulai login Google. Pastikan provider Google sudah aktif di Supabase.' };
    }
  };

  const sendPasswordReset = async (email: string): Promise<{ error?: string }> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.toLowerCase(), {
        redirectTo: window.location.origin,
      });
      if (error) return { error: normalizeAuthError(error.message) };
      return {};
    } catch (error: any) {
      return { error: normalizeAuthError(error?.message || 'Unable to send reset email. Please try again.') };
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<{ error?: string }> => {
    if (!user) return { error: 'You need to sign in again.' };

    try {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (verifyError) return { error: 'Current password is incorrect.' };

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      return {};
    } catch {
      return { error: 'Network error. Please try again.' };
    }
  };

  const logoutUser = () => {
    setUser(null);
    cacheAuthSession(null);
    void supabase.auth.signOut();
    // Clear splash screen flag
    sessionStorage.removeItem('splashShown');
  };

  const toggleAutoplayVideo = () => {
    setAutoplayVideo((prev: boolean) => {
      const next = !prev;
      localStorage.setItem('afterme_autoplay_video', String(next));
      void updateUserPreferences({ autoplayVideo: next });
      return next;
    });
  };

  const toggleFavorite = (businessId: string) => {
    setFavorites((prev: string[]) => {
      const wasFavorite = prev.includes(businessId);
      const next = wasFavorite
        ? prev.filter((id: string) => id !== businessId) 
        : [...prev, businessId];
      if (!user) localStorage.setItem('afterme_favorites', JSON.stringify(next));
      if (user) {
        const url = wasFavorite
          ? `/api/users/${user.id}/favorites/${businessId}`
          : `/api/users/${user.id}/favorites`;
        void getAuthHeaders().then(headers =>
          fetch(url, {
            method: wasFavorite ? 'DELETE' : 'POST',
            headers,
            body: wasFavorite ? undefined : JSON.stringify({ businessId }),
          })
        ).catch(error => console.error('Favorite sync failed', error));
      }
      return next;
    });
  };

  const refreshData = async () => {
    try {
      const bizRes = await fetch('/api/businesses');
      const bizData = await readArrayResponse<Business>(bizRes);
      setBusinesses(bizData);

      if (user) {
        const authHeaders = await getAuthHeaders(false);
        const [qRes, aRes, mRes, prefRes, favRes] = await Promise.all([
          fetch(`/api/queues/user/${user.id}`, { headers: authHeaders }),
          fetch(`/api/appointments/user/${user.id}`, { headers: authHeaders }),
          fetch(`/api/messages/${user.id}`, { headers: authHeaders }),
          fetch(`/api/users/${user.id}/preferences`, { headers: authHeaders }),
          fetch(`/api/users/${user.id}/favorites`, { headers: authHeaders })
        ]);
        const qData = await readArrayResponse<QueueItem>(qRes);
        const aData = await readArrayResponse<Appointment>(aRes);
        const mData = await readArrayResponse<Message>(mRes);
        const prefData = prefRes.ok ? await prefRes.json() : null;
        const favData = await readArrayResponse<string>(favRes);
        const activeBusinessIds = Array.from(
          new Set(qData.map(q => q.businessId))
        );
        const queuePairs = await Promise.all(
          activeBusinessIds.map(async (businessId) => {
            const res = await fetch(`/api/queues/business/${businessId}`, { headers: authHeaders });
            const queues = await readArrayResponse<QueueItem>(res);
            return [businessId, queues] as const;
          })
        );

        setUserQueues(qData);
        setBusinessQueues(Object.fromEntries(queuePairs));
        setAppointments(aData);
        setMessages(mData);
        setFavorites(Array.isArray(favData) ? favData : []);
        if (prefData) {
          const nextPrefs = { ...defaultUserPreferences, ...prefData };
          setUserPreferences(nextPrefs);
          setAutoplayVideo(nextPrefs.autoplayVideo);
          setThemeState(nextPrefs.theme);
          setLocaleState(nextPrefs.locale);
        }
      } else {
        setUserQueues([]);
        setBusinessQueues({});
        setAppointments([]);
        setMessages([]);
        setUserPreferences(defaultUserPreferences);
      }
    } catch (error) {
      console.error('Refresh failed', error);
    }
  };

  // Targeted refresh for queues only (avoids re-fetching everything)
  const refreshQueues = useCallback(async () => {
    if (!user) return;
    try {
      const authHeaders = await getAuthHeaders(false);
      const qRes = await fetch(`/api/queues/user/${user.id}`, { headers: authHeaders });
      const qData = await readArrayResponse<QueueItem>(qRes);
      setUserQueues(qData);
      const activeBusinessIds = Array.from(new Set(qData.map(q => q.businessId)));
      const queuePairs = await Promise.all(
        activeBusinessIds.map(async (businessId) => {
          const res = await fetch(`/api/queues/business/${businessId}`, { headers: authHeaders });
          const queues = await readArrayResponse<QueueItem>(res);
          return [businessId, queues] as const;
        })
      );
      setBusinessQueues(Object.fromEntries(queuePairs));
    } catch (error) {
      console.error('Queue refresh failed', error);
    }
  }, [user]);

  // Targeted refresh for messages only
  const refreshMessages = useCallback(async () => {
    if (!user) return;
    try {
      const authHeaders = await getAuthHeaders(false);
      const mRes = await fetch(`/api/messages/${user.id}`, { headers: authHeaders });
      const mData = await readArrayResponse<Message>(mRes);
      setMessages(mData);
    } catch (error) {
      console.error('Message refresh failed', error);
    }
  }, [user]);

  const fetchSlots = async (businessId: string) => {
    const res = await fetch(`/api/businesses/${businessId}/slots`);
    return await res.json();
  };

  const addServiceReview = async (businessId: string, serviceId: string, rating: number, comment: string) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/businesses/${businessId}/services/${serviceId}/reviews`, {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ rating, comment })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to add review');
      }
      await refreshData();
    } catch (error) {
      console.error('Failed to add review', error);
      throw error;
    }
  };

  const joinQueue = async (businessId: string, serviceIds: string[], serviceNotes?: Record<string, string>) => {
    if (!user) return;
    try {
      const res = await fetch('/api/queues/join', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          businessId,
          serviceIds,
          serviceNotes
        })
      });
      if (res.ok) {
        await refreshData();
      }
    } catch (error) {
      console.error('Join failed', error);
    }
  };

  const bookAppointment = async (businessId: string, serviceIds: string[], date: string, time: string, serviceNotes?: Record<string, string>) => {
    if (!user) return;
    try {
      const res = await fetch('/api/appointments/book', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          businessId,
          serviceIds,
          date,
          time,
          serviceNotes
        })
      });
      if (res.ok) {
        await refreshData();
      }
    } catch (error) {
      console.error('Booking failed', error);
    }
  };

  const cancelQueue = async (queueId: string) => {
    try {
      const res = await fetch('/api/queues/cancel', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ queueId })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Cancel failed');
      }
      await refreshData();
    } catch (error) {
      console.error('Cancel failed', error);
      throw error;
    }
  };

  const callNext = async (businessId: string) => {
    try {
      const res = await fetch('/api/owner/call-next', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ businessId })
      });
      if (res.ok) {
        await refreshData();
      }
    } catch (error) {
      console.error('Call next failed', error);
    }
  };

  const callSpecificQueue = async (businessId: string, queueId: string) => {
    try {
      const res = await fetch('/api/owner/call-specific', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ businessId, queueId })
      });
      if (res.ok) {
        await refreshData();
      }
    } catch (error) {
      console.error('Call specific queue failed', error);
    }
  };

  const reorderQueues = async (businessId: string, queueIds: string[]) => {
    try {
      const res = await fetch('/api/owner/queues/reorder', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ businessId, queueIds })
      });
      if (res.ok) {
        await refreshData();
      }
    } catch (error) {
      console.error('Reorder failed', error);
    }
  };

  const updateQueueNumber = async (queueId: string, newNumber: number) => {
    try {
      const res = await fetch(`/api/owner/queues/${queueId}/number`, {
        method: 'PATCH',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ queueNumber: newNumber })
      });
      if (res.ok) {
        await refreshData();
      }
    } catch (error) {
      console.error('Update number failed', error);
    }
  };

  const updateNotificationSettings = async (businessId: string, settings: Partial<Business['notificationSettings']>) => {
    try {
      const res = await fetch(`/api/businesses/${businessId}/settings`, {
        method: 'PATCH',
        headers: await getAuthHeaders(),
        body: JSON.stringify(settings)
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Update settings failed', error);
    }
  };

  const updateAppointmentStatus = async (appointmentId: string, status: Appointment['status']) => {
    try {
      const res = await fetch('/api/owner/appointments/status', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ appointmentId, status })
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Update appointment status failed', error);
    }
  };

  const toggleBusinessStatus = async (businessId: string, isOpen: boolean) => {
    try {
      const res = await fetch('/api/owner/status', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ businessId, isOpen })
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Toggle status failed', error);
    }
  };

  const sendMessage = async (businessId: string, text: string, type: 'chat' | 'notification' = 'chat', relatedId?: string) => {
    if (!user) return;
    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          businessId,
          text,
          type,
          relatedId
        })
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Send message failed', error);
    }
  };

  const ensureChatWelcome = async (businessId: string) => {
    if (!user) return;
    try {
      const res = await fetch('/api/messages/welcome', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ businessId })
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Welcome message failed', error);
    }
  };

  const deleteChatThread = async (businessId: string) => {
    if (!user) return;
    try {
      const res = await fetch('/api/messages/thread/delete', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ businessId })
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Delete chat failed', error);
    }
  };

  const markMessageRead = async (messageId: string) => {
    try {
      const res = await fetch('/api/messages/read', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ messageId })
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Mark read failed', error);
    }
  };

  const updateBusinessProfile = async (businessId: string, updates: Partial<Business>) => {
    try {
      const res = await fetch(`/api/owner/business/${businessId}`, {
        method: 'PATCH',
        headers: await getAuthHeaders(),
        body: JSON.stringify(updates)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Update business profile failed');
      }
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Update business profile failed', error);
      throw error;
    }
  };

  const addBusinessService = async (businessId: string, service: ServicePayload) => {
    try {
      const res = await fetch(`/api/owner/business/${businessId}/services`, {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify(service)
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Add service failed', error);
    }
  };

  const updateBusinessService = async (serviceId: string, updates: Partial<ServicePayload>) => {
    try {
      const res = await fetch(`/api/owner/services/${serviceId}`, {
        method: 'PATCH',
        headers: await getAuthHeaders(),
        body: JSON.stringify(updates)
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Update service failed', error);
    }
  };

  const deleteBusinessService = async (serviceId: string) => {
    try {
      const res = await fetch(`/api/owner/services/${serviceId}`, {
        method: 'DELETE',
        headers: await getAuthHeaders(false)
      });
      if (res.ok) await refreshData();
    } catch (error) {
      console.error('Delete service failed', error);
    }
  };

  const addBusiness = async (business: Omit<Business, 'services' | 'currentNumber' | 'totalWaiting' | 'avgWaitTimePerPerson'>) => {
    if (!user) throw new Error('You need to sign in before adding a business.');

    try {
      const res = await fetch('/api/businesses', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          ...business,
          ownerName: user.name,
          ownerEmail: user.email,
        }),
      });
      if (res.ok) {
        await refreshData();
      } else {
        const contentType = res.headers.get('content-type') ?? '';
        const err = contentType.includes('application/json')
          ? await res.json().catch(() => ({}))
          : { error: await res.text().catch(() => '') };
        const message = [err.error, err.hint].filter(Boolean).join(' ');
        throw new Error(message || `Gagal membuat bisnis. Server mengembalikan status ${res.status}.`);
      }
    } catch (error) {
      console.error('Add business failed:', error);
      throw error;
    }
  };

  useEffect(() => {
    // Fetch data on mount and when user changes
    void refreshData();

    // Shared SSE for real-time updates with auto-reconnect
    const unsubscribe = sseManager.subscribe((data) => {
      if (data.type === 'update') {
        void refreshData();
      }
    });

    return unsubscribe;
  }, [user]);

  const localizedBusinesses = React.useMemo(() => {
    return businesses.map((b: Business) => getLocalizedBusiness(b, locale));
  }, [businesses, locale]);

  return (
    <AppContext.Provider value={{
      user,
      locale,
      setLocale,
      loginUser,
      signupUser,
      resendEmailConfirmation,
      signInWithGoogle,
      sendPasswordReset,
      changePassword,
      logoutUser,
      businesses: localizedBusinesses,
      userQueues,
      businessQueues,
      appointments,
      messages,
      favorites,
      userPreferences,
      loading,
      autoplayVideo,
      theme,
      setTheme,
      updateUserPreferences,
      toggleAutoplayVideo,
      refreshData,
      refreshQueues,
      refreshMessages,
      joinQueue,
      bookAppointment,
      cancelQueue,
      callNext,
      callSpecificQueue,
      reorderQueues,
      updateQueueNumber,
      updateNotificationSettings,
      updateAppointmentStatus,
      toggleBusinessStatus,
      sendMessage,
      ensureChatWelcome,
      deleteChatThread,
      markMessageRead,
      toggleFavorite,
      fetchSlots,
      addServiceReview,
      updateBusinessProfile,
      addBusinessService,
      updateBusinessService,
      deleteBusinessService,
      addBusiness
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
