import type { ReactNode } from "react";

export interface Review {
  id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface Service {
  desc: ReactNode;
  id: string;
  name: string;
  price: number;
  duration: number;
  description?: string;
  instructions?: string;
  reviews?: Review[];
}

export type ServicePayload = Pick<Service, 'name' | 'price' | 'duration'> & Partial<Pick<Service, 'description' | 'instructions'>>;

export type BusinessPlanId = 'starter' | 'growth' | 'pro';

export type BusinessPlanOwnerFeature =
  | 'dashboard'
  | 'queue'
  | 'appointments'
  | 'services'
  | 'reports'
  | 'operations'
  | 'customization'
  | 'billing'
  | 'ai_studio';

export interface BusinessPlan {
  id: BusinessPlanId;
  name: string;
  price: string;
  desc: string;
  features: string[];
  ownerFeatures: BusinessPlanOwnerFeature[];
  maxServices: number;
  maxOutlets: number;
  cmsEnabled: boolean;
  recommended?: boolean;
}

export interface QueueItem {
  id: string;
  businessId: string;
  userId: string;
  userName: string;
  services: string[];
  serviceNotes?: Record<string, string>;
  queueNumber: number;
  status: 'waiting' | 'calling' | 'ongoing' | 'completed' | 'cancelled';
  createdAt: number;
  calledAt?: number | null;
}

export interface Appointment {
  id: string;
  businessId: string;
  userId: string;
  userName: string;
  services: string[];
  serviceNotes?: Record<string, string>;
  date: string;
  time: string;
  status: 'booked' | 'completed' | 'cancelled';
  createdAt: number;
}

export interface Business {
  id: string;
  slug?: string;
  slugChangeCount?: number;
  lastSlugChangedAt?: string | null;
  name: string;
  description: string;
  imageUrl: string;
  images?: string[];
  videoUrl?: string;
  category: string;
  services: Service[];
  openingHours: string;
  currentNumber: number;
  totalWaiting: number;
  avgWaitTimePerPerson: number;
  howItWorks?: string[];
  keyDifferentiators?: string[];
  features?: { icon: string; label: string }[];
  isOpen?: boolean;
  visitNotes?: string;
  address?: string;
  ownerId?: string;
  notificationSettings?: {
    enabled: boolean;
    minutesBefore: number;
    messageTemplate: string;
    aiEnabled?: boolean;
    aiModel?: string;
    aiTemperature?: number;
    aiSystemInstruction?: string;
    planId?: BusinessPlanId;
    ownerName?: string;
    ownerWhatsapp?: string;
    selectedPlan?: BusinessPlanId;
    billingCycle?: 'monthly' | 'yearly';
    subscription?: {
      provider?: string;
      orderId?: string;
      status?: string;
      paidAt?: string;
      amount?: number;
      billingCycle?: 'monthly' | 'yearly';
    };
    cmsConfig?: {
      components: {
        id: string;
        label: string;
        enabled: boolean;
        title: string;
        body: string;
      }[];
    };
  };
}

export interface Message {
  id: string;
  userId: string;
  businessId: string;
  sender: 'user' | 'business';
  text: string;
  type: 'chat' | 'notification';
  relatedId?: string; // queueId or appointmentId
  read: boolean;
  createdAt: number;
}

export type AppView = 'home' | 'detail' | 'queue' | 'history' | 'profile' | 'owner' | 'messages' | 'favorites' | 'search' | 'facilities' | 'saas';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'owner';
  tenantId?: string | null;
}

export interface UserPreferences {
  pushEnabled: boolean;
  emailEnabled: boolean;
  locationEnabled: boolean;
  publicProfile: boolean;
  autoplayVideo: boolean;
  theme: 'light' | 'dark' | 'system';
  locale: 'en' | 'id';
}
