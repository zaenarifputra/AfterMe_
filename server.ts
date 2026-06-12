import { config } from 'dotenv';
config({ path: '.env.local' });
config(); // fallback ke .env jika ada
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { createHash } from 'crypto';
import WebSocket from 'ws';

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

if (!ai) {
  console.warn('WARNING: GEMINI_API_KEY is not set. AI Studio features will run in offline/fallback mode.');
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── Supabase client ──────────────────────────────────────────
const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY!;
const supabaseServerKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.warn('WARNING: SUPABASE_SERVICE_ROLE_KEY is not set. Server data access falls back to anon key; keep RLS disabled only for local MVP demos.');
}

const supabaseClientOptions = {
  realtime: {
    transport: WebSocket,
  },
};

const supabase = createClient(supabaseUrl, supabaseServerKey, supabaseClientOptions);
const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, supabaseClientOptions);

type AuthedRequest = Request & {
  authUser?: SupabaseUser;
};

type BusinessPlanId = 'starter' | 'growth' | 'pro';

const ownerPlanPrices: Record<Exclude<BusinessPlanId, 'starter'>, number> = {
  growth: 99000,
  pro: 249000,
};

const midtransServerKey = process.env.MIDTRANS_SERVER_KEY ?? '';
const midtransClientKey = process.env.MIDTRANS_CLIENT_KEY ?? '';
const midtransMerchantId = process.env.MIDTRANS_MERCHANT_ID ?? '';
const midtransIsProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
const midtransSnapBaseUrl = midtransIsProduction
  ? 'https://app.midtrans.com/snap/v1'
  : 'https://app.sandbox.midtrans.com/snap/v1';

const planEntitlements: Record<BusinessPlanId, {
  maxServices: number;
  canManageServices: boolean;
  canUseReports: boolean;
  canUseOperations: boolean;
  canUseCustomization: boolean;
  canUseAiStudio: boolean;
}> = {
  starter: {
    maxServices: 5,
    canManageServices: true,
    canUseReports: false,
    canUseOperations: false,
    canUseCustomization: false,
    canUseAiStudio: false,
  },
  growth: {
    maxServices: 50,
    canManageServices: true,
    canUseReports: true,
    canUseOperations: false,
    canUseCustomization: false,
    canUseAiStudio: true,
  },
  pro: {
    maxServices: 250,
    canManageServices: true,
    canUseReports: true,
    canUseOperations: true,
    canUseCustomization: true,
    canUseAiStudio: true,
  },
};

function normalizePlanId(value: unknown): BusinessPlanId {
  return value === 'growth' || value === 'pro' ? value : 'starter';
}

function getOwnerPlanAmount(planId: BusinessPlanId) {
  return planId === 'starter' ? 0 : ownerPlanPrices[planId];
}

function getOwnerPlanName(planId: BusinessPlanId) {
  if (planId === 'growth') return 'AfterMe Growth';
  if (planId === 'pro') return 'AfterMe Pro';
  return 'AfterMe Starter';
}

function createMidtransSignature(orderId: string, statusCode: string, grossAmount: string) {
  return createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${midtransServerKey}`)
    .digest('hex');
}

function isMidtransPaidStatus(notification: any) {
  const status = notification?.transaction_status;
  const fraudStatus = notification?.fraud_status;
  return status === 'settlement' || (status === 'capture' && (!fraudStatus || fraudStatus === 'accept'));
}

async function createMidtransSnapTransaction(payload: Record<string, any>) {
  if (!midtransServerKey || !midtransClientKey) {
    throw new Error('MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY belum dikonfigurasi di environment server.');
  }

  const auth = Buffer.from(`${midtransServerKey}:`).toString('base64');
  const response = await fetch(`${midtransSnapBaseUrl}/transactions`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error_messages?.join(', ') || data?.message || 'Tidak bisa membuat transaksi Midtrans.');
  }
  return data as { token: string; redirect_url: string };
}

function slugifyBusiness(value: unknown) {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function isValidBusinessSlug(value: string) {
  return /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])?$/.test(value);
}

async function createUniqueBusinessSlug(baseValue: unknown, excludeBusinessId?: string) {
  const base = slugifyBusiness(baseValue) || `toko-${Date.now().toString().slice(-6)}`;
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const suffix = attempt === 0 ? '' : `-${attempt + 1}`;
    const candidate = `${base.slice(0, 48 - suffix.length)}${suffix}`;
    let query = supabase
      .from('businesses')
      .select('id')
      .eq('slug', candidate)
      .limit(1);
    if (excludeBusinessId) query = query.neq('id', excludeBusinessId);
    const { data, error } = await query;
    if (error) throw error;
    if (!data?.length) return candidate;
  }
  return `${base.slice(0, 38)}-${Date.now().toString().slice(-8)}`;
}

function getPlanFromBusinessRow(business: any): BusinessPlanId {
  return normalizePlanId(parseNotificationSettings(business?.notification_settings).planId);
}

function getBearerToken(req: Request) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

function getSupabaseForRequest(req: Request) {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return supabase;

  const token = getBearerToken(req);
  if (!token) return supabase;

  return createClient(supabaseUrl, supabaseAnonKey, {
    realtime: {
      transport: WebSocket,
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

async function requireAuth(req: AuthedRequest, res: Response) {
  if (req.authUser) return req.authUser;

  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Login required.' });
    return null;
  }

  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return null;
  }

  req.authUser = data.user;
  return data.user;
}

async function requireSameUser(req: AuthedRequest, res: Response, userId: string) {
  const authUser = await requireAuth(req, res);
  if (!authUser) return null;
  if (authUser.id !== userId) {
    res.status(403).json({ error: 'You can only access your own account data.' });
    return null;
  }
  return authUser;
}

async function requireBusinessOwner(req: AuthedRequest, res: Response, businessId: string) {
  const authUser = await requireAuth(req, res);
  if (!authUser) return null;

  const db = getSupabaseForRequest(req);
  const { data: business, error } = await db
    .from('businesses')
    .select('id, owner_id, notification_settings, slug, slug_change_count')
    .eq('id', businessId)
    .maybeSingle();

  if (error) {
    res.status(500).json({ error: error.message });
    return null;
  }
  if (!business) {
    res.status(404).json({ error: 'Business not found.' });
    return null;
  }
  if (business.owner_id !== authUser.id) {
    res.status(403).json({ error: 'Only the business owner can perform this action.' });
    return null;
  }

  return { authUser, business, planId: getPlanFromBusinessRow(business), entitlements: planEntitlements[getPlanFromBusinessRow(business)] };
}

// Subscribe to public postgres changes in Supabase in real-time
supabase
  .channel('postgres-changes')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public' },
    (payload) => {
      console.log(`🔄 DB Realtime Event: ${payload.table} | ${payload.eventType}`);
      broadcastUpdate();
    }
  )
  .subscribe();

// ── SSE broadcast ────────────────────────────────────────────
let clients: { id: string; res: any }[] = [];

function broadcastUpdate() {
  clients.forEach(c => {
    try { c.res.write(`data: ${JSON.stringify({ type: 'update' })}\n\n`); }
    catch { /* ignore dead connections */ }
  });
}

function parseNotificationSettings(settings: any) {
  const defaultSettings = {
    enabled: true,
    minutesBefore: 60,
    messageTemplate: 'Reminder: Your appointment at {business} is at {time}.',
    planId: 'starter',
    cmsConfig: {
      components: [],
    },
  };
  if (typeof settings === 'string') {
    try {
      return { ...defaultSettings, ...JSON.parse(settings) };
    } catch {
      return defaultSettings;
    }
  }
  return { ...defaultSettings, ...(settings ?? {}) };
}

// ── Helper: map DB row → Business shape expected by frontend ─
function mapBusiness(b: any, services: any[] = []) {
  return {
    id: b.id,
    slug: b.slug ?? '',
    slugChangeCount: b.slug_change_count ?? 0,
    lastSlugChangedAt: b.last_slug_changed_at ?? null,
    name: b.name,
    description: b.description,
    imageUrl: b.image_url,
    images: b.images ?? [],
    videoUrl: b.video_url ?? '',
    category: b.category,
    openingHours: b.opening_hours,
    currentNumber: b.current_number,
    totalWaiting: b.total_waiting,
    avgWaitTimePerPerson: b.avg_wait_time_per_person,
    howItWorks: b.how_it_works ?? [],
    keyDifferentiators: b.key_differentiators ?? [],
    features: b.features ?? [],
    isOpen: b.is_open,
    visitNotes: b.visit_notes,
    address: b.address,
    ownerId: b.owner_id,
    notificationSettings: parseNotificationSettings(b.notification_settings),
    services: services.map(s => ({
      id: s.id,
      name: s.name,
      price: s.price,
      duration: s.duration,
      description: s.description,
      instructions: s.instructions,
      reviews: (s.reviews ?? []).map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        userName: r.user_name,
        rating: r.rating,
        comment: r.comment,
        createdAt: new Date(r.created_at).getTime(),
      })),
    })),
  };
}

function mapQueue(q: any) {
  return {
    id: q.id,
    businessId: q.business_id,
    userId: q.user_id,
    userName: q.user_name,
    services: q.services ?? [],
    serviceNotes: q.service_notes ?? {},
    queueNumber: q.queue_number,
    status: q.status,
    createdAt: new Date(q.created_at).getTime(),
    calledAt: q.called_at ? new Date(q.called_at).getTime() : null,
  };
}

function mapAppointment(a: any) {
  return {
    id: a.id,
    businessId: a.business_id,
    userId: a.user_id,
    userName: a.user_name,
    services: a.services ?? [],
    serviceNotes: a.service_notes ?? {},
    date: a.date,
    time: a.time,
    status: a.status,
    createdAt: new Date(a.created_at).getTime(),
  };
}

function mapMessage(m: any) {
  return {
    id: m.id,
    userId: m.user_id,
    businessId: m.business_id,
    sender: m.sender,
    text: m.text,
    type: m.type,
    relatedId: m.related_id,
    read: m.read,
    createdAt: new Date(m.created_at).getTime(),
  };
}

function mapUserPreferences(row: any) {
  return {
    pushEnabled: row.push_enabled ?? true,
    emailEnabled: row.email_enabled ?? true,
    locationEnabled: row.location_enabled ?? true,
    publicProfile: row.public_profile ?? false,
    autoplayVideo: row.autoplay_video ?? true,
    theme: row.theme ?? 'system',
    locale: row.locale ?? 'en',
  };
}

function includesAny(text: string, words: string[]) {
  return words.some(word => text.includes(word));
}

function formatCurrency(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);
  if (amount <= 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function generateBusinessAutoReply(message: string, business: any, services: any[] = []) {
  const text = message.toLowerCase();
  const serviceList = services.slice(0, 5).map(service => {
    const duration = service.duration ? `, ${service.duration} menit` : '';
    return `- ${service.name}: ${formatCurrency(service.price)}${duration}`;
  }).join('\n');
  const waitMinutes = Math.max(0, (business.total_waiting ?? 0) * (business.avg_wait_time_per_person ?? 5));

  if (includesAny(text, ['halo', 'hai', 'hi', 'hello', 'pagi', 'siang', 'sore', 'malam'])) {
    return `Halo! Ini ${business.name}. Ada yang bisa kami bantu? Anda bisa tanya layanan, harga, jam buka, lokasi, booking, atau kondisi antrian.`;
  }

  if (includesAny(text, ['jam', 'buka', 'tutup', 'open', 'close', 'operasional'])) {
    return `${business.name} buka pada ${business.opening_hours || 'jam operasional yang tertera di profil toko'}. Status saat ini: ${business.is_open ? 'buka dan menerima pelanggan' : 'sedang tutup/offline'}.`;
  }

  if (includesAny(text, ['alamat', 'lokasi', 'dimana', 'di mana', 'maps', 'parkir', 'datang'])) {
    return business.address
      ? `Lokasi ${business.name}: ${business.address}. ${business.visit_notes ? `Catatan kunjungan: ${business.visit_notes}` : 'Silakan datang sesuai giliran atau jadwal Anda.'}`
      : `Alamat detail ${business.name} belum tersedia di sistem. Silakan cek profil toko atau kirim pertanyaan lokasi yang lebih spesifik.`;
  }

  if (includesAny(text, ['antri', 'antrian', 'queue', 'menunggu', 'nunggu', 'giliran', 'nomor', 'berapa lama', 'estimasi'])) {
    return `Kondisi antrian ${business.name} saat ini: nomor yang sedang dilayani #${business.current_number ?? 0}, ${business.total_waiting ?? 0} orang menunggu, estimasi sekitar ${waitMinutes} menit. Data ini bisa berubah realtime saat toko memanggil nomor berikutnya.`;
  }

  if (includesAny(text, ['layanan', 'service', 'menu', 'perawatan', 'produk', 'treatment'])) {
    return services.length > 0
      ? `Layanan yang tersedia di ${business.name}:\n${serviceList}\n\nAnda bisa pilih layanan dari profil toko lalu masuk antrian atau buat janji temu.`
      : `${business.name} belum memiliki daftar layanan di sistem. Silakan tanyakan kebutuhan Anda, nanti kami bantu arahkan.`;
  }

  if (includesAny(text, ['harga', 'biaya', 'tarif', 'price', 'bayar', 'gratis'])) {
    return services.length > 0
      ? `Berikut kisaran harga layanan di ${business.name}:\n${serviceList}\n\nHarga final mengikuti layanan yang Anda pilih di aplikasi.`
      : `Informasi harga ${business.name} belum tersedia di sistem. Silakan sebutkan layanan yang Anda butuhkan.`;
  }

  if (includesAny(text, ['booking', 'reservasi', 'janji', 'appointment', 'jadwal', 'slot'])) {
    return `Untuk booking di ${business.name}, buka profil toko, pilih layanan, lalu pilih menu Janji Temu dan slot waktu yang tersedia. Jika ingin datang langsung, Anda juga bisa masuk ke Antrian Langsung.`;
  }

  if (includesAny(text, ['batal', 'cancel', 'ubah jadwal', 'reschedule', 'ganti jadwal'])) {
    return `Anda bisa membatalkan antrian dari halaman Antrian. Untuk janji temu, buka detail booking Anda lalu pilih Batalkan jika masih tersedia. Setelah dibatalkan, status akan diperbarui otomatis.`;
  }

  if (includesAny(text, ['syarat', 'persiapan', 'bawa', 'dokumen', 'catatan', 'instruksi'])) {
    const instructions = services
      .filter(service => service.instructions)
      .slice(0, 3)
      .map(service => `- ${service.name}: ${service.instructions}`)
      .join('\n');
    return instructions
      ? `Persiapan untuk layanan di ${business.name}:\n${instructions}`
      : business.visit_notes
        ? `Catatan kunjungan ${business.name}: ${business.visit_notes}`
        : `Belum ada instruksi khusus dari ${business.name}. Silakan datang sesuai jadwal atau giliran Anda.`;
  }

  return `Terima kasih sudah menghubungi ${business.name}. Kami bisa bantu informasi layanan, harga, jam buka, lokasi, booking, pembatalan, atau kondisi antrian. Saat ini estimasi antrian sekitar ${waitMinutes} menit dengan ${business.total_waiting ?? 0} orang menunggu.`;
}

function generateBusinessWelcome(business: any, services: any[] = []) {
  const topServices = services.slice(0, 3).map(service => service.name).join(', ');
  const waitMinutes = Math.max(0, (business.total_waiting ?? 0) * (business.avg_wait_time_per_person ?? 5));
  const serviceHint = topServices
    ? ` Layanan populer kami: ${topServices}.`
    : '';

  return `Selamat datang di ${business.name}! Saya asisten otomatis toko ini.${serviceHint} Anda bisa tanya tentang layanan, harga, jam buka, lokasi, booking, pembatalan, atau kondisi antrian. Saat ini estimasi antrian sekitar ${waitMinutes} menit. Mau tanya apa?`;
}

async function getBusinessQueueStats(businessId: string) {
  const { data, error } = await supabase
    .from('queues')
    .select('queue_number, status')
    .eq('business_id', businessId)
    .in('status', ['waiting', 'calling']);

  if (error) return { totalWaiting: 0, currentNumber: 0 };

  const activeRows = data ?? [];
  const calling = activeRows.find(q => q.status === 'calling');
  return {
    totalWaiting: activeRows.length,
    currentNumber: calling?.queue_number ?? 0,
  };
}

async function syncBusinessQueueStats(businessId: string) {
  const stats = await getBusinessQueueStats(businessId);
  const update: Record<string, number> = { total_waiting: stats.totalWaiting };
  if (stats.currentNumber > 0) update.current_number = stats.currentNumber;

  await supabase
    .from('businesses')
    .update(update)
    .eq('id', businessId);
}

// ── Server ───────────────────────────────────────────────────
async function startServer() {
  const app = express();
  app.use(express.json());

  // ── POST /api/auth/signup ────────────────────────────────
  // Supabase Auth handles sign up, sign in, password reset, and password updates on the client.

  // ── POST /api/auth/login ─────────────────────────────────
  app.post('/api/auth/login', (_req, res) => {
    res.status(410).json({ error: 'Legacy auth endpoint removed. Use Supabase Auth.' });
  });

  // ── POST /api/auth/social ────────────────────────────────
  app.post('/api/auth/social', (_req, res) => {
    res.status(410).json({ error: 'Legacy social auth endpoint removed. Use Supabase Auth.' });
  });

  app.post('/api/auth/change-password', (_req, res) => {
    res.status(410).json({ error: 'Legacy password endpoint removed. Use Supabase Auth.' });
  });

  // ── GET /api/health ──────────────────────────────────────────
  app.get('/api/health', async (_req, res) => {
    let supabaseStatus = 'disconnected';
    try {
      const { error } = await supabase.from('businesses').select('id').limit(1);
      if (!error) {
        supabaseStatus = 'connected';
      }
    } catch (e) {
      // ignore
    }

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      supabase: supabaseStatus,
      version: '1.0.0'
    });
  });

  // ── GET /api/businesses ──────────────────────────────────
  app.post('/api/auth/google-oauth-url', async (req, res) => {
    const { authUrl } = req.body;
    if (!authUrl || typeof authUrl !== 'string') {
      return res.status(400).json({ error: 'Google auth URL is required.' });
    }

    try {
      const supabaseUrl = new URL(process.env.SUPABASE_URL!);
      const url = new URL(authUrl);
      if (url.hostname !== supabaseUrl.hostname || !url.pathname.endsWith('/auth/v1/authorize')) {
        return res.status(400).json({ error: 'Invalid Google auth URL.' });
      }

      url.searchParams.set('skip_http_redirect', 'true');
      const response = await fetch(url.toString(), {
        headers: { Accept: 'application/json' },
        redirect: 'manual',
      });
      const contentType = response.headers.get('content-type') ?? '';
      const payload = contentType.includes('application/json')
        ? await response.json().catch(() => null)
        : null;

      const locationHeader = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && locationHeader) {
        return res.json({ url: locationHeader });
      }

      if (!response.ok) {
        const message = typeof payload?.msg === 'string'
          ? payload.msg
          : typeof payload?.message === 'string'
          ? payload.message
          : typeof payload?.error === 'string'
          ? payload.error
          : 'Unable to start Google sign-in.';
        if (message.toLowerCase().includes('provider is not enabled')) {
          return res.status(400).json({
            error: 'Google login belum aktif di Supabase. Aktifkan provider Google di Authentication > Sign In / Providers > Supabase Auth.',
          });
        }
        console.warn('Google OAuth preparation failed:', {
          status: response.status,
          contentType,
          payload,
          hasLocation: Boolean(locationHeader),
        });
        return res.status(response.status).json({ error: message });
      }

      const redirectUrl = typeof payload?.url === 'string'
        ? payload.url
        : typeof payload?.redirect_to === 'string'
        ? payload.redirect_to
        : typeof payload?.redirectTo === 'string'
        ? payload.redirectTo
        : locationHeader;
      if (!redirectUrl) return res.status(502).json({ error: 'Google redirect URL not returned by Supabase.' });
      res.json({ url: redirectUrl });
    } catch {
      res.status(500).json({ error: 'Unable to prepare Google sign-in.' });
    }
  });

  app.get('/api/users/:userId/preferences', async (req, res) => {
    const { userId } = req.params;
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    if (data) return res.json(mapUserPreferences(data));

    const defaults = {
      user_id: userId,
      push_enabled: true,
      email_enabled: true,
      location_enabled: true,
      public_profile: false,
      autoplay_video: true,
      theme: 'system',
      locale: 'en',
    };
    const { data: created, error: createError } = await supabase
      .from('user_preferences')
      .insert(defaults)
      .select()
      .single();
    if (createError) return res.status(500).json({ error: createError.message });
    res.json(mapUserPreferences(created));
  });

  app.patch('/api/users/:userId/preferences', async (req, res) => {
    const { userId } = req.params;
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const update: Record<string, unknown> = { user_id: userId, updated_at: new Date().toISOString() };
    const allowed = {
      pushEnabled: 'push_enabled',
      emailEnabled: 'email_enabled',
      locationEnabled: 'location_enabled',
      publicProfile: 'public_profile',
      autoplayVideo: 'autoplay_video',
      theme: 'theme',
      locale: 'locale',
    } as const;

    for (const [camel, snake] of Object.entries(allowed)) {
      if (camel in req.body) update[snake] = req.body[camel];
    }

    const { data, error } = await supabase
      .from('user_preferences')
      .upsert(update, { onConflict: 'user_id' })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json(mapUserPreferences(data));
  });

  app.get('/api/users/:userId/favorites', async (req, res) => {
    const { userId } = req.params;
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const { data, error } = await supabase
      .from('user_favorites')
      .select('business_id')
      .eq('user_id', userId);
    if (error) return res.status(500).json({ error: error.message });
    res.json((data ?? []).map(row => row.business_id));
  });

  app.post('/api/users/:userId/favorites', async (req, res) => {
    const { userId } = req.params;
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const { businessId } = req.body;
    if (!businessId) return res.status(400).json({ error: 'businessId is required.' });

    const { error } = await supabase
      .from('user_favorites')
      .upsert({ user_id: userId, business_id: businessId }, { onConflict: 'user_id,business_id' });
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.delete('/api/users/:userId/favorites/:businessId', async (req, res) => {
    const { userId, businessId } = req.params;
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const { error } = await supabase
      .from('user_favorites')
      .delete()
      .eq('user_id', userId)
      .eq('business_id', businessId);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  app.post('/api/notifications/email/test', async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId is required.' });
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const { data: user, error: userError } = await supabase
      .from('users')
      .select('email, name')
      .eq('id', userId)
      .maybeSingle();
    if (userError) return res.status(500).json({ error: userError.message });
    if (!user?.email) return res.status(404).json({ error: 'Email akun belum tersedia.' });

    const { data: prefs } = await supabase
      .from('user_preferences')
      .select('email_enabled')
      .eq('user_id', userId)
      .maybeSingle();
    if (prefs?.email_enabled === false) {
      return res.status(400).json({ error: 'Notifikasi email sedang nonaktif.' });
    }

    if (!process.env.RESEND_API_KEY && !process.env.SMTP_HOST) {
      return res.json({
        message: `Notifikasi email aktif untuk ${user.email}. Provider email belum dikonfigurasi, jadi pengiriman email sungguhan belum dijalankan.`,
        configured: false,
      });
    }

    res.json({
      message: `Provider email terdeteksi. Email test siap dikirim ke ${user.email}.`,
      configured: true,
    });
  });

  app.get('/api/businesses', async (_req, res) => {
    let { data: bizRows, error: bizErr } = await supabase
      .from('businesses')
      .select('*')
      .order('name');

    if (bizErr) return res.status(500).json({ error: bizErr.message });

    const { data: activeQueues } = await supabase
      .from('queues')
      .select('business_id, queue_number, status')
      .in('status', ['waiting', 'calling']);

    bizRows = (bizRows ?? []).map(biz => {
      const rows = (activeQueues ?? []).filter(q => q.business_id === biz.id);
      const calling = rows.find(q => q.status === 'calling');
      return {
        ...biz,
        total_waiting: rows.length,
        current_number: calling?.queue_number ?? biz.current_number ?? 0,
      };
    });

    // Fetch services + reviews for all businesses in one query
    const { data: svcRows } = await supabase
      .from('services')
      .select('*, reviews(*)');

    const businesses = (bizRows ?? []).map(b => {
      const services = (svcRows ?? []).filter(s => s.business_id === b.id);
      return mapBusiness(b, services);
    });

    res.json(businesses);
  });

  // ── GET /api/businesses/by-slug/:slug ─────────────────────
  app.get('/api/businesses/by-slug/:slug', async (req, res) => {
    const slug = slugifyBusiness(req.params.slug);
    if (!slug || !isValidBusinessSlug(slug)) {
      return res.status(400).json({ error: 'Slug toko tidak valid.' });
    }

    const { data: biz, error: bizErr } = await supabase
      .from('businesses')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (bizErr) return res.status(500).json({ error: bizErr.message });
    if (!biz) return res.status(404).json({ error: 'Toko tidak ditemukan.' });

    const { data: activeQueues } = await supabase
      .from('queues')
      .select('business_id, queue_number, status')
      .eq('business_id', biz.id)
      .in('status', ['waiting', 'calling']);

    const rows = activeQueues ?? [];
    const calling = rows.find(q => q.status === 'calling');
    const enrichedBiz = {
      ...biz,
      total_waiting: rows.length,
      current_number: calling?.queue_number ?? biz.current_number ?? 0,
    };

    const { data: services } = await supabase
      .from('services')
      .select('*, reviews(*)')
      .eq('business_id', biz.id);

    res.json(mapBusiness(enrichedBiz, services ?? []));
  });

  // ── POST /api/businesses ──────────────────────────────────
  app.post('/api/businesses', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { id, name, description, category, openingHours, address, notificationSettings } = req.body;
    const ownerId = authUser.id;
    if (!id || !name) {
      return res.status(400).json({ error: 'id and name are required.' });
    }

    const db = getSupabaseForRequest(req);
    const { data: existingOwner, error: ownerLookupError } = await db
      .from('users')
      .select('id')
      .eq('id', ownerId)
      .maybeSingle();

    if (ownerLookupError) {
      return res.status(500).json({
        error: ownerLookupError.message,
        hint: 'Tidak bisa memeriksa profil owner. Pastikan policy SELECT tabel users mengizinkan user membaca profilnya sendiri.',
      });
    }

    if (!existingOwner) {
      const ownerProfile = {
        id: ownerId,
        name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'Owner',
        email: authUser.email?.toLowerCase() ?? `${ownerId}@afterme.local`,
      };

      const { error: ownerCreateError } = await db
        .from('users')
        .insert(ownerProfile);

      if (ownerCreateError) {
        return res.status(403).json({
          error: 'Profil akun belum tersinkron ke tabel users.',
          hint: 'Buka Supabase SQL Editor lalu izinkan INSERT/SELECT users untuk auth.uid(), atau tambahkan SUPABASE_SERVICE_ROLE_KEY di backend. Setelah itu login ulang dan buat toko lagi.',
          details: ownerCreateError.message,
        });
      }
    }

    const initialNotificationSettings = {
      ...parseNotificationSettings(notificationSettings),
      planId: 'starter' as BusinessPlanId,
    };
    const slug = await createUniqueBusinessSlug(name || id);

    const { data, error } = await db.from('businesses').insert({
      id,
      slug,
      slug_change_count: 0,
      name,
      description: description || '',
      image_url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
      images: [],
      video_url: '',
      category: category || 'Services',
      opening_hours: openingHours || '09:00 - 18:00',
      current_number: 0,
      total_waiting: 0,
      avg_wait_time_per_person: 10,
      how_it_works: [],
      key_differentiators: [],
      features: [],
      is_open: true,
      visit_notes: '',
      address: address || '',
      notification_settings: initialNotificationSettings,
      owner_id: ownerId,
    }).select().single();

    if (error) {
      return res.status(500).json({
        error: error.message,
        hint: 'Pastikan migration owner_id sudah dijalankan: ALTER TABLE businesses ADD COLUMN owner_id text REFERENCES users(id).',
      });
    }
    broadcastUpdate();
    res.json(mapBusiness(data));
  });

  // ── PATCH /api/businesses/:id/settings ──────────────────
  app.patch('/api/businesses/:id/settings', async (req, res) => {
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, req.params.id);
    if (!ownerContext) return;

    const { data: biz } = await supabase
      .from('businesses')
      .select('notification_settings')
      .eq('id', req.params.id)
      .single();

    if (!biz) return res.status(404).json({ error: 'Business not found' });

    const currentSettings = parseNotificationSettings(biz.notification_settings);
    const incomingSettings = { ...(req.body ?? {}) };
    delete incomingSettings.planId;

    const wantsAiStudio = ['aiEnabled', 'aiModel', 'aiTemperature', 'aiSystemInstruction']
      .some(key => Object.prototype.hasOwnProperty.call(incomingSettings, key));
    if (wantsAiStudio && !ownerContext.entitlements.canUseAiStudio) {
      return res.status(403).json({ error: 'AI CS Studio tersedia mulai paket Growth.' });
    }

    if (incomingSettings.cmsConfig && !ownerContext.entitlements.canUseCustomization) {
      return res.status(403).json({ error: 'Mini CMS tersedia di paket Pro.' });
    }

    const merged = { ...currentSettings, ...incomingSettings, planId: currentSettings.planId };
    const { error } = await supabase
      .from('businesses')
      .update({ notification_settings: merged })
      .eq('id', req.params.id);

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json(merged);
  });

  // ── POST /api/subscriptions/checkout ──────────────────────
  app.post('/api/subscriptions/checkout', async (req, res) => {
    const { businessId, planId: rawPlanId } = req.body as { businessId?: string; planId?: BusinessPlanId };
    if (!businessId) return res.status(400).json({ error: 'businessId is required.' });

    const planId = normalizePlanId(rawPlanId);
    if (planId === 'starter') {
      return res.status(400).json({ error: 'Paket Starter gratis tidak membutuhkan pembayaran.' });
    }

    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, businessId);
    if (!ownerContext) return;

    const amount = getOwnerPlanAmount(planId);
    const db = getSupabaseForRequest(req);
    const { data: business, error: businessError } = await db
      .from('businesses')
      .select('id, name, owner_id, notification_settings')
      .eq('id', businessId)
      .maybeSingle();

    if (businessError) return res.status(500).json({ error: businessError.message });
    if (!business) return res.status(404).json({ error: 'Business not found.' });

    const orderId = `AFM-${Date.now()}-${uuidv4().slice(0, 8)}`;
    const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const customerName = ownerContext.authUser.user_metadata?.full_name
      || ownerContext.authUser.user_metadata?.name
      || ownerContext.authUser.email?.split('@')[0]
      || 'AfterMe Owner';

    try {
      const snap = await createMidtransSnapTransaction({
        transaction_details: {
          order_id: orderId,
          gross_amount: amount,
        },
        item_details: [
          {
            id: `afterme-${planId}`,
            price: amount,
            quantity: 1,
            name: `${getOwnerPlanName(planId)} Subscription`,
            merchant_name: 'AfterMe',
          },
        ],
        customer_details: {
          first_name: customerName,
          email: ownerContext.authUser.email,
        },
        custom_field1: businessId,
        custom_field2: planId,
        callbacks: {
          finish: `${appUrl}/owner/billing?order_id=${orderId}`,
        },
      });

      const { error: txError } = await supabase
        .from('payment_transactions')
        .insert({
          id: orderId,
          business_id: businessId,
          owner_id: ownerContext.authUser.id,
          plan_id: planId,
          amount,
          currency: 'IDR',
          status: 'pending',
          payment_provider: 'midtrans',
          snap_token: snap.token,
          snap_redirect_url: snap.redirect_url,
          raw_response: snap,
        });

      if (txError) return res.status(500).json({ error: txError.message });

      res.json({
        orderId,
        planId,
        amount,
        token: snap.token,
        redirectUrl: snap.redirect_url,
        clientKey: midtransClientKey,
        isProduction: midtransIsProduction,
        merchantId: midtransMerchantId,
      });
    } catch (error: any) {
      res.status(500).json({ error: error?.message || 'Tidak bisa membuat checkout Midtrans.' });
    }
  });

  // ── POST /api/subscriptions/webhook ───────────────────────
  app.post('/api/subscriptions/webhook', async (req, res) => {
    if (!midtransServerKey) {
      return res.status(500).json({ error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi.' });
    }

    const notification = req.body ?? {};
    const orderId = String(notification.order_id ?? '');
    const statusCode = String(notification.status_code ?? '');
    const grossAmount = String(notification.gross_amount ?? '');
    const signatureKey = String(notification.signature_key ?? '');

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return res.status(400).json({ error: 'Payload webhook Midtrans tidak lengkap.' });
    }

    const expectedSignature = createMidtransSignature(orderId, statusCode, grossAmount);
    if (signatureKey !== expectedSignature) {
      return res.status(403).json({ error: 'Signature Midtrans tidak valid.' });
    }

    const { data: transaction, error: txLookupError } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (txLookupError) return res.status(500).json({ error: txLookupError.message });
    if (!transaction) return res.status(404).json({ error: 'Transaksi tidak ditemukan.' });

    const nextStatus = notification.transaction_status ?? 'unknown';
    const paid = isMidtransPaidStatus(notification);

    const { error: txUpdateError } = await supabase
      .from('payment_transactions')
      .update({
        status: nextStatus,
        payment_type: notification.payment_type ?? null,
        transaction_time: notification.transaction_time ?? null,
        fraud_status: notification.fraud_status ?? null,
        raw_notification: notification,
        settled_at: paid ? new Date().toISOString() : transaction.settled_at,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId);

    if (txUpdateError) return res.status(500).json({ error: txUpdateError.message });

    if (paid) {
      const { data: business, error: businessError } = await supabase
        .from('businesses')
        .select('notification_settings')
        .eq('id', transaction.business_id)
        .maybeSingle();

      if (businessError) return res.status(500).json({ error: businessError.message });
      const currentSettings = parseNotificationSettings(business?.notification_settings);
      const nextSettings = {
        ...currentSettings,
        planId: normalizePlanId(transaction.plan_id),
        subscription: {
          provider: 'midtrans',
          orderId,
          status: nextStatus,
          paidAt: new Date().toISOString(),
          amount: transaction.amount,
        },
      };

      const { error: businessUpdateError } = await supabase
        .from('businesses')
        .update({ notification_settings: nextSettings })
        .eq('id', transaction.business_id);

      if (businessUpdateError) return res.status(500).json({ error: businessUpdateError.message });
      broadcastUpdate();
    }

    res.json({ success: true });
  });

  // ── GET /api/businesses/:id/slots ───────────────────────
  app.get('/api/businesses/:id/slots', async (req, res) => {
    const { data: appts } = await supabase
      .from('appointments')
      .select('date, time')
      .eq('business_id', req.params.id)
      .eq('status', 'booked');

    const booked = new Set((appts ?? []).map((a: any) => `${a.date}T${a.time}`));
    const slots: { date: string; time: string; available: boolean }[] = [];
    const today = new Date();

    for (let d = 0; d < 7; d++) {
      const date = new Date(today);
      date.setDate(today.getDate() + d);
      const dateStr = date.toISOString().split('T')[0];
      for (let h = 9; h < 18; h++) {
        for (const m of [0, 30]) {
          const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
          slots.push({ date: dateStr, time: timeStr, available: !booked.has(`${dateStr}T${timeStr}`) });
        }
      }
    }
    res.json(slots);
  });

  // ── POST /api/businesses/:id/services/:sid/reviews ──────
  app.post('/api/businesses/:id/services/:sid/reviews', async (req, res) => {
    const { userId, userName, rating, comment } = req.body;
    const { error } = await supabase.from('reviews').insert({
      id: uuidv4(),
      service_id: req.params.sid,
      user_id: userId,
      user_name: userName,
      rating,
      comment,
    });
    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json({ success: true });
  });

  // ── GET /api/queues/user/:userId ─────────────────────────
  app.get('/api/queues/user/:userId', async (req, res) => {
    const { data, error } = await supabase
      .from('queues')
      .select('*')
      .eq('user_id', req.params.userId)
      .order('created_at');

    if (error) return res.status(500).json({ error: error.message });
    res.json((data ?? []).map(mapQueue));
  });

  // ── POST /api/queues/join ────────────────────────────────
  app.post('/api/queues/join', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { businessId, serviceIds, serviceNotes } = req.body;
    const userId = authUser.id;
    const userName = authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User';

    // Get next queue number
    const { data: last } = await supabase
      .from('queues')
      .select('queue_number')
      .eq('business_id', businessId)
      .order('queue_number', { ascending: false })
      .limit(1)
      .single();

    const { data: business } = await supabase
      .from('businesses')
      .select('current_number')
      .eq('id', businessId)
      .single();

    const queueNumber = Math.max(last?.queue_number ?? 0, business?.current_number ?? 0) + 1;

    const { data, error } = await supabase.from('queues').insert({
      id: uuidv4(),
      business_id: businessId,
      user_id: userId,
      user_name: userName,
      services: serviceIds,
      service_notes: serviceNotes ?? {},
      queue_number: queueNumber,
      status: 'waiting',
    }).select().single();

    if (error) return res.status(500).json({ error: error.message });

    await syncBusinessQueueStats(businessId);
    broadcastUpdate();
    res.json(mapQueue(data));
  });

  // ── POST /api/queues/cancel ──────────────────────────────
  app.post('/api/queues/cancel', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { queueId } = req.body;
    const { data: queue, error: findError } = await supabase
      .from('queues')
      .select('id, business_id, user_id, status')
      .eq('id', queueId)
      .single();

    if (findError || !queue) return res.status(404).json({ error: 'Queue not found' });
    if (queue.user_id !== authUser.id) {
      const { data: business } = await supabase.from('businesses').select('owner_id').eq('id', queue.business_id).single();
      if (!business || business.owner_id !== authUser.id) {
        return res.status(403).json({ error: 'You are not authorized to cancel this queue.' });
      }
    }

    if (!['waiting', 'calling'].includes(queue.status)) {
      return res.status(409).json({ error: 'This queue can no longer be cancelled' });
    }

    const { error } = await supabase
      .from('queues')
      .update({ status: 'cancelled' })
      .eq('id', queueId);

    if (error) return res.status(500).json({ error: error.message });
    await syncBusinessQueueStats(queue.business_id);
    broadcastUpdate();
    res.json({ success: true });
  });

  // ── GET /api/appointments/user/:userId ───────────────────
  app.get('/api/appointments/user/:userId', async (req, res) => {
    const { userId } = req.params;
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('user_id', userId)
      .order('date')
      .order('time');

    if (error) return res.status(500).json({ error: error.message });
    res.json((data ?? []).map(mapAppointment));
  });

  // ── POST /api/appointments/book ──────────────────────────
  app.post('/api/appointments/book', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { businessId, serviceIds, date, time, serviceNotes } = req.body;
    const userId = authUser.id;
    const userName = authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User';

    const { data, error } = await supabase.from('appointments').insert({
      id: uuidv4(),
      business_id: businessId,
      user_id: userId,
      user_name: userName,
      services: serviceIds,
      service_notes: serviceNotes ?? {},
      date,
      time,
      status: 'booked',
    }).select().single();

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json(mapAppointment(data));
  });

  // ── GET /api/messages/:userId ────────────────────────────
  app.get('/api/messages/:userId', async (req, res) => {
    const { userId } = req.params;
    const authUser = await requireSameUser(req as AuthedRequest, res, userId);
    if (!authUser) return;

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at');

    if (error) return res.status(500).json({ error: error.message });
    res.json((data ?? []).map(mapMessage));
  });

  // ── POST /api/ai-studio/test ─────────────────────────────
  app.post('/api/ai-studio/test', async (req, res) => {
    const { message, systemInstruction, model, temperature, businessId } = req.body;
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, businessId);
    if (!ownerContext) return;

    if (!ai) {
      return res.json({
        text: `[OFFLINE MODE] Gemini API Key belum terkonfigurasi di file .env.local, sehingga pengujian AI Studio berjalan secara offline. Anda mengetik: "${message}"`
      });
    }

    try {
      const { data: business } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();

      const { data: services } = await supabase
        .from('services')
        .select('*')
        .eq('business_id', businessId);

      let contextStr = '';
      if (business) {
        const servicesContext = (services ?? []).map(s => {
          const duration = s.duration ? `, ${s.duration} menit` : '';
          return `- ${s.name}: ${formatCurrency(s.price)}${duration}. ${s.description || ''}`;
        }).join('\n');
        const waitMinutes = Math.max(0, (business.total_waiting ?? 0) * (business.avg_wait_time_per_person ?? 5));

        contextStr = `
Informasi Bisnis Saat Ini:
- Nama Bisnis: ${business.name}
- Deskripsi: ${business.description || '-'}
- Alamat: ${business.address || '-'}
- Jam Buka: ${business.opening_hours || '-'}
- Kondisi Antrian Saat Ini: Antrian sedang berjalan ke nomor #${business.current_number ?? 0}. Ada ${business.total_waiting ?? 0} orang yang sedang mengantri. Estimasi waktu tunggu sekitar ${waitMinutes} menit.
- Catatan Kunjungan: ${business.visit_notes || '-'}

Daftar Layanan Toko Anda:
${servicesContext}
`;
      }

      const fullSystemInstruction = `
${systemInstruction || ''}

${contextStr}

PENTING:
1. Jawab pertanyaan pengguna dengan ramah, informatif, dan padat.
2. Usahakan panjang balasan maksimal 3 kalimat untuk kesesuaian tampilan chat mobile.
3. Gunakan informasi bisnis dan layanan di atas sebagai satu-satunya panduan faktual Anda.
`;

      const response = await ai.models.generateContent({
        model: model || 'gemini-1.5-flash',
        contents: message,
        config: {
          systemInstruction: fullSystemInstruction,
          temperature: typeof temperature === 'number' ? temperature : 0.7,
        }
      });

      res.json({ text: response.text || 'Tidak ada respon dari model.' });
    } catch (error: any) {
      console.error('AI Studio sandbox error:', error);
      res.status(500).json({ error: error.message || 'Gagal memproses pesan pengujian.' });
    }
  });

  // ── POST /api/messages/send ──────────────────────────────
  app.post('/api/messages/send', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { businessId, text, type, relatedId } = req.body;
    const userId = authUser.id;

    const { data: business } = await supabase
      .from('businesses')
      .select('owner_id')
      .eq('id', businessId)
      .maybeSingle();

    const messageSender = (business && business.owner_id === authUser.id) ? 'business' : 'user';

    const { data, error } = await supabase.from('messages').insert({
      id: uuidv4(),
      user_id: userId,
      business_id: businessId,
      sender: messageSender,
      text,
      type: type ?? 'chat',
      related_id: relatedId ?? null,
      read: false,
    }).select().single();

    if (error) return res.status(500).json({ error: error.message });
    let autoReply = null;

    if (messageSender === 'user' && (type ?? 'chat') === 'chat' && String(text ?? '').trim()) {
      const [{ data: business }, { data: services }] = await Promise.all([
        supabase
          .from('businesses')
          .select('*')
          .eq('id', businessId)
          .single(),
        supabase
          .from('services')
          .select('*')
          .eq('business_id', businessId)
          .order('name'),
      ]);

      if (business) {
        let replyText = '';
        const notifSettings = parseNotificationSettings(business.notification_settings);
        const aiEnabled = notifSettings.aiEnabled === true;

        if (aiEnabled && ai) {
          try {
            const systemInst = notifSettings.aiSystemInstruction || '';
            const aiModel = notifSettings.aiModel || 'gemini-1.5-flash';
            const aiTemp = typeof notifSettings.aiTemperature === 'number' ? notifSettings.aiTemperature : 0.7;

            const servicesContext = (services ?? []).map(s => {
              const duration = s.duration ? `, ${s.duration} menit` : '';
              return `- ${s.name}: ${formatCurrency(s.price)}${duration}. ${s.description || ''}`;
            }).join('\n');
            const waitMinutes = Math.max(0, (business.total_waiting ?? 0) * (business.avg_wait_time_per_person ?? 5));

            const fullSystemInstruction = `
${systemInst}

Informasi Bisnis Saat Ini:
- Nama Bisnis: ${business.name}
- Deskripsi: ${business.description || '-'}
- Alamat: ${business.address || '-'}
- Jam Buka: ${business.opening_hours || '-'}
- Kondisi Antrian Saat Ini: Antrian sedang berjalan ke nomor #${business.current_number ?? 0}. Ada ${business.total_waiting ?? 0} orang yang sedang mengantri. Estimasi waktu tunggu sekitar ${waitMinutes} menit.
- Catatan Kunjungan: ${business.visit_notes || '-'}

Daftar Layanan Toko Anda:
${servicesContext}

PENTING:
1. Jawab pertanyaan pengguna dengan ramah, informatif, dan padat.
2. Usahakan panjang balasan maksimal 3 kalimat untuk kesesuaian tampilan chat mobile.
3. Gunakan informasi bisnis dan layanan di atas sebagai satu-satunya panduan faktual Anda.
`;

            const response = await ai.models.generateContent({
              model: aiModel,
              contents: text,
              config: {
                systemInstruction: fullSystemInstruction,
                temperature: aiTemp,
              }
            });
            replyText = response.text || 'Maaf, saya tidak dapat menjawab saat ini.';
          } catch (err) {
            console.error('Gemini live auto-reply error:', err);
            replyText = generateBusinessAutoReply(text, business, services ?? []);
          }
        } else {
          replyText = generateBusinessAutoReply(text, business, services ?? []);
        }

        const { data: reply, error: replyError } = await supabase.from('messages').insert({
          id: uuidv4(),
          user_id: userId,
          business_id: businessId,
          sender: 'business',
          text: replyText,
          type: 'chat',
          related_id: data.id,
          read: false,
        }).select().single();

        if (!replyError && reply) autoReply = mapMessage(reply);
      }
    }

    broadcastUpdate();
    res.json({ message: mapMessage(data), autoReply });
  });

  // ── POST /api/messages/read ──────────────────────────────
  app.post('/api/messages/welcome', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { businessId } = req.body;
    const userId = authUser.id;
    if (!businessId) return res.status(400).json({ error: 'businessId is required.' });

    const { data: existing, error: existingError } = await supabase
      .from('messages')
      .select('id')
      .eq('user_id', userId)
      .eq('business_id', businessId)
      .limit(1);

    if (existingError) return res.status(500).json({ error: existingError.message });
    if ((existing ?? []).length > 0) return res.json({ created: false });

    const [{ data: business }, { data: services }] = await Promise.all([
      supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single(),
      supabase
        .from('services')
        .select('*')
        .eq('business_id', businessId)
        .order('name'),
    ]);

    if (!business) return res.status(404).json({ error: 'Business not found.' });

    const { data: message, error } = await supabase.from('messages').insert({
      id: uuidv4(),
      user_id: userId,
      business_id: businessId,
      sender: 'business',
      text: generateBusinessWelcome(business, services ?? []),
      type: 'chat',
      related_id: null,
      read: false,
    }).select().single();

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json({ created: true, message: mapMessage(message) });
  });

  app.post('/api/messages/thread/delete', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { businessId } = req.body;
    const userId = authUser.id;
    if (!businessId) return res.status(400).json({ error: 'businessId is required.' });

    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('user_id', userId)
      .eq('business_id', businessId);

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json({ success: true });
  });

  app.post('/api/messages/read', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { messageId } = req.body;
    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('id', messageId);

    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // ── Owner: GET /api/owner/queues/:businessId ─────────────
  app.get('/api/owner/queues/:businessId', async (req, res) => {
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, req.params.businessId);
    if (!ownerContext) return;

    const { data, error } = await supabase
      .from('queues')
      .select('*')
      .eq('business_id', req.params.businessId)
      .in('status', ['waiting', 'calling', 'ongoing'])
      .order('queue_number');

    if (error) return res.status(500).json({ error: error.message });
    res.json((data ?? []).map(mapQueue));
  });

  // ── Owner: POST /api/owner/call-next ────────────────────
  app.get('/api/queues/business/:businessId', async (req, res) => {
    const authUser = await requireAuth(req as AuthedRequest, res);
    if (!authUser) return;

    const { data, error } = await supabase
      .from('queues')
      .select('*')
      .eq('business_id', req.params.businessId)
      .order('queue_number');

    if (error) return res.status(500).json({ error: error.message });
    res.json((data ?? []).map(mapQueue));
  });

  app.get('/api/appointments/business/:businessId', async (req, res) => {
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, req.params.businessId);
    if (!ownerContext) return;

    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('business_id', req.params.businessId)
      .order('date')
      .order('time');

    if (error) return res.status(500).json({ error: error.message });
    res.json((data ?? []).map(mapAppointment));
  });

  app.post('/api/owner/call-next', async (req, res) => {
    const { businessId } = req.body;
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, businessId);
    if (!ownerContext) return;

    // Mark current 'calling' as 'ongoing'
    await supabase
      .from('queues')
      .update({ status: 'ongoing' })
      .eq('business_id', businessId)
      .eq('status', 'calling');

    // Get next waiting
    const { data: next } = await supabase
      .from('queues')
      .select('*')
      .eq('business_id', businessId)
      .eq('status', 'waiting')
      .order('queue_number')
      .limit(1)
      .single();

    if (next) {
      const { error: callError } = await supabase
        .from('queues')
        .update({ status: 'calling', called_at: new Date().toISOString() })
        .eq('id', next.id);
      if (callError) {
        await supabase
          .from('queues')
          .update({ status: 'calling' })
          .eq('id', next.id);
      }

      // Update business current_number
      await supabase
        .from('businesses')
        .update({ current_number: next.queue_number })
        .eq('id', businessId);

      // Send notification message to user
      await supabase.from('messages').insert({
        id: uuidv4(),
        user_id: next.user_id,
        business_id: businessId,
        sender: 'business',
        text: `Your number #${next.queue_number} is being called! Please proceed to the counter.`,
        type: 'notification',
        related_id: next.id,
        read: false,
      });
    }

    await syncBusinessQueueStats(businessId);
    broadcastUpdate();
    res.json({ success: true, called: next ? mapQueue(next) : null });
  });

  // ── Owner: POST /api/owner/queues/reorder ───────────────
  app.post('/api/owner/queues/reorder', async (req, res) => {
    const { businessId, queueIds } = req.body as { businessId: string; queueIds: string[] };
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, businessId);
    if (!ownerContext) return;

    const updates = queueIds.map((id, index) =>
      supabase.from('queues').update({ queue_number: index + 1 }).eq('id', id)
    );
    await Promise.all(updates);

    broadcastUpdate();
    res.json({ success: true });
  });

  // ── Owner: PATCH /api/owner/queues/:id/number ───────────
  app.patch('/api/owner/queues/:id/number', async (req, res) => {
    const { data: queue } = await supabase.from('queues').select('business_id').eq('id', req.params.id).maybeSingle();
    if (!queue) return res.status(404).json({ error: 'Queue not found.' });
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, queue.business_id);
    if (!ownerContext) return;

    const { queueNumber } = req.body;
    const { error } = await supabase
      .from('queues')
      .update({ queue_number: queueNumber })
      .eq('id', req.params.id);

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json({ success: true });
  });

  // ── Owner: POST /api/owner/complete ─────────────────────
  app.post('/api/owner/complete', async (req, res) => {
    const { queueId } = req.body;
    const { data: queue } = await supabase
      .from('queues')
      .select('business_id')
      .eq('id', queueId)
      .maybeSingle();

    if (!queue) return res.status(404).json({ error: 'Queue not found.' });
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, queue.business_id);
    if (!ownerContext) return;

    const { error } = await supabase
      .from('queues')
      .update({ status: 'completed' })
      .eq('id', queueId);

    if (error) return res.status(500).json({ error: error.message });
    await syncBusinessQueueStats(queue.business_id);
    broadcastUpdate();
    res.json({ success: true });
  });

  // ── Owner: POST /api/owner/appointments/status ──────────
  app.post('/api/owner/appointments/status', async (req, res) => {
    const { appointmentId, status } = req.body;
    const { data: appointment } = await supabase
      .from('appointments')
      .select('business_id')
      .eq('id', appointmentId)
      .maybeSingle();

    if (!appointment) return res.status(404).json({ error: 'Appointment not found.' });
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, appointment.business_id);
    if (!ownerContext) return;

    const { error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', appointmentId);

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json({ success: true });
  });

  // ── Owner: POST /api/owner/status ───────────────────────
  app.post('/api/owner/status', async (req, res) => {
    const { businessId, isOpen } = req.body;
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, businessId);
    if (!ownerContext) return;

    const { error } = await supabase
      .from('businesses')
      .update({ is_open: isOpen })
      .eq('id', businessId);

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json({ success: true });
  });

  // ── Owner: PATCH /api/owner/business/:id ──────────────────
  app.patch('/api/owner/business/:id', async (req, res) => {
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, req.params.id);
    if (!ownerContext) return;

    const { name, description, openingHours, address, visitNotes, howItWorks, keyDifferentiators, features, slug } = req.body;
    const update: Record<string, any> = {};
    if (name !== undefined) update.name = name;
    if (description !== undefined) update.description = description;
    if (openingHours !== undefined) update.opening_hours = openingHours;
    if (address !== undefined) update.address = address;
    if (visitNotes !== undefined) update.visit_notes = visitNotes;
    if (howItWorks !== undefined) update.how_it_works = howItWorks;
    if (keyDifferentiators !== undefined) update.key_differentiators = keyDifferentiators;
    if (features !== undefined) update.features = features;

    if (slug !== undefined) {
      const nextSlug = slugifyBusiness(slug);
      const currentSlug = ownerContext.business.slug ?? '';
      if (!nextSlug || !isValidBusinessSlug(nextSlug)) {
        return res.status(400).json({
          error: 'Slug toko tidak valid. Gunakan 2-48 karakter huruf kecil, angka, atau tanda hubung.',
        });
      }

      if (nextSlug !== currentSlug) {
        const currentCount = Number(ownerContext.business.slug_change_count ?? 0);
        if (ownerContext.planId === 'starter' && currentCount >= 2) {
          return res.status(403).json({
            error: 'Batas edit link toko gratis sudah habis. Upgrade paket untuk edit link toko tanpa batas.',
          });
        }

        const { data: existingSlug, error: slugLookupError } = await supabase
          .from('businesses')
          .select('id')
          .eq('slug', nextSlug)
          .neq('id', req.params.id)
          .maybeSingle();

        if (slugLookupError) return res.status(500).json({ error: slugLookupError.message });
        if (existingSlug) {
          return res.status(409).json({ error: 'Link toko ini sudah dipakai bisnis lain.' });
        }

        update.slug = nextSlug;
        update.slug_change_count = currentCount + 1;
        update.last_slug_changed_at = new Date().toISOString();
      }
    }

    const { data, error } = await supabase
      .from('businesses')
      .update(update)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json(data);
  });

  // ── Owner: POST /api/owner/business/:id/services ─────────
  app.post('/api/owner/business/:id/services', async (req, res) => {
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, req.params.id);
    if (!ownerContext) return;
    if (!ownerContext.entitlements.canManageServices) {
      return res.status(403).json({ error: 'Paket bisnis Anda belum mengaktifkan pengelolaan layanan.' });
    }

    const { name, price, duration, description, instructions } = req.body;
    if (!name) return res.status(400).json({ error: 'Service name is required.' });

    const { count, error: countError } = await supabase
      .from('services')
      .select('id', { count: 'exact', head: true })
      .eq('business_id', req.params.id);
    if (countError) return res.status(500).json({ error: countError.message });
    if ((count ?? 0) >= ownerContext.entitlements.maxServices) {
      return res.status(403).json({
        error: `Paket ${ownerContext.planId} membatasi maksimal ${ownerContext.entitlements.maxServices} layanan. Upgrade paket untuk menambahkan layanan lagi.`,
      });
    }

    const { data, error } = await supabase
      .from('services')
      .insert({
        id: uuidv4(),
        business_id: req.params.id,
        name,
        price: Number(price ?? 0),
        duration: Number(duration ?? 30),
        description: description ?? '',
        instructions: instructions ?? ''
      })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json(data);
  });

  // ── Owner: PATCH /api/owner/services/:sid ────────────────
  app.patch('/api/owner/services/:sid', async (req, res) => {
    const { data: service } = await supabase
      .from('services')
      .select('business_id')
      .eq('id', req.params.sid)
      .maybeSingle();
    if (!service?.business_id) return res.status(404).json({ error: 'Service not found.' });
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, service.business_id);
    if (!ownerContext) return;

    const { name, price, duration, description, instructions } = req.body;
    const update: Record<string, any> = {};
    if (name !== undefined) update.name = name;
    if (price !== undefined) update.price = Number(price);
    if (duration !== undefined) update.duration = Number(duration);
    if (description !== undefined) update.description = description;
    if (instructions !== undefined) update.instructions = instructions;

    const { data, error } = await supabase
      .from('services')
      .update(update)
      .eq('id', req.params.sid)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json(data);
  });

  // ── Owner: DELETE /api/owner/services/:sid ───────────────
  app.delete('/api/owner/services/:sid', async (req, res) => {
    const { data: service } = await supabase
      .from('services')
      .select('business_id')
      .eq('id', req.params.sid)
      .maybeSingle();
    if (!service?.business_id) return res.status(404).json({ error: 'Service not found.' });
    const ownerContext = await requireBusinessOwner(req as AuthedRequest, res, service.business_id);
    if (!ownerContext) return;

    const { error } = await supabase
      .from('services')
      .delete()
      .eq('id', req.params.sid);

    if (error) return res.status(500).json({ error: error.message });
    broadcastUpdate();
    res.json({ success: true });
  });

  // ── SSE /api/realtime ────────────────────────────────────
  app.get('/api/realtime', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const clientId = uuidv4();
    clients.push({ id: clientId, res });
    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

    req.on('close', () => {
      clients = clients.filter(c => c.id !== clientId);
    });
  });

  // ── Background: appointment reminders ───────────────────
  setInterval(async () => {
    const now = Date.now();
    const { data: appts } = await supabase
      .from('appointments')
      .select('*, businesses(notification_settings, name), user_preferences(email_enabled)')
      .eq('status', 'booked');

    for (const appt of appts ?? []) {
      const biz = appt.businesses as any;
      if (!biz?.notification_settings?.enabled) continue;
      const prefRows = Array.isArray(appt.user_preferences) ? appt.user_preferences : [];
      if (prefRows[0]?.email_enabled === false) continue;

      const appTime = new Date(`${appt.date}T${appt.time}`).getTime();
      const triggerTime = appTime - biz.notification_settings.minutesBefore * 60 * 1000;

      if (now >= triggerTime && now < appTime) {
        const { data: exists } = await supabase
          .from('messages')
          .select('id')
          .eq('user_id', appt.user_id)
          .eq('type', 'notification')
          .ilike('text', `%${appt.time}%`)
          .limit(1)
          .single();

        if (!exists) {
          const text = biz.notification_settings.messageTemplate
            .replace('{business}', biz.name)
            .replace('{time}', appt.time);

          await supabase.from('messages').insert({
            id: uuidv4(),
            user_id: appt.user_id,
            business_id: appt.business_id,
            sender: 'business',
            text,
            type: 'notification',
            related_id: appt.id,
            read: false,
          });
          broadcastUpdate();
        }
      }
    }
  }, 60_000);

  // ── Vite dev middleware / Static serving ─────────────────
  const port = parseInt(process.env.PORT ?? '3000', 10);

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve('dist')));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      res.sendFile(path.resolve('dist/index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, () => {
    console.log(`✅ Server running at http://localhost:${port}`);
    console.log(`🗄️  Connected to Supabase: ${process.env.SUPABASE_URL}`);
  });
}

startServer().catch(console.error);
