import type { Locale } from './i18n';
import type { BusinessPlan } from '../types';

export type { BusinessPlan, BusinessPlanId, BusinessPlanOwnerFeature } from '../types';

export function getBusinessPlans(locale: Locale): BusinessPlan[] {
  const isId = locale === 'id';

  return [
    {
      id: 'starter',
      name: 'Starter',
      price: isId ? 'Gratis' : 'Free',
      desc: isId ? 'Untuk mulai mencoba antrean digital.' : 'Start trying digital queues.',
      features: [
        isId ? '1 outlet bisnis' : '1 business outlet',
        isId ? 'Maksimal 5 layanan/menu' : 'Up to 5 services/menu items',
        isId ? 'Antrean realtime dasar' : 'Basic realtime queue',
        isId ? 'Chat pelanggan dasar' : 'Basic customer chat',
      ],
      ownerFeatures: ['dashboard', 'queue', 'appointments', 'services', 'customization', 'billing'],
      maxServices: 5,
      maxOutlets: 1,
      cmsEnabled: false,
    },
    {
      id: 'growth',
      name: 'Growth',
      price: 'Rp99rb/bln',
      desc: isId ? 'Untuk UMKM yang mulai ramai.' : 'For growing SMB operations.',
      recommended: true,
      features: [
        'AI customer service',
        isId ? 'Maksimal 50 layanan/menu' : 'Up to 50 services/menu items',
        isId ? 'Laporan antrean & booking' : 'Queue and booking reports',
        isId ? 'Kelola layanan/menu' : 'Manage services/menu',
      ],
      ownerFeatures: ['dashboard', 'queue', 'appointments', 'services', 'reports', 'customization', 'billing', 'ai_studio'],
      maxServices: 50,
      maxOutlets: 1,
      cmsEnabled: false,
    },
    {
      id: 'pro',
      name: 'Pro',
      price: 'Rp249rb/bln',
      desc: isId ? 'Untuk operasional multi-staf.' : 'For multi-staff operations.',
      features: [
        isId ? 'Multi counter & staf' : 'Multi counter and staff',
        isId ? 'Analitik lanjutan' : 'Advanced analytics',
        isId ? 'Prioritas dukungan' : 'Priority support',
        isId ? 'Mini CMS komponen owner' : 'Owner mini CMS components',
      ],
      ownerFeatures: ['dashboard', 'queue', 'appointments', 'services', 'reports', 'operations', 'customization', 'billing', 'ai_studio'],
      maxServices: 250,
      maxOutlets: 5,
      cmsEnabled: true,
    },
  ];
}
