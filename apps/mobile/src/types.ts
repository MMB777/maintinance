import type { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

export type Ts = FirebaseFirestoreTypes.Timestamp;
export type Role = 'customer' | 'technician' | 'supervisor' | 'admin';
export type Category = 'ac' | 'electric' | 'plumbing' | 'other';
export type OrderStatus =
  | 'pending_dispatch'
  | 'awaiting_acceptance'
  | 'accepted'
  | 'en_route'
  | 'in_progress'
  | 'completed'
  | 'closed'
  | 'cancelled';
export type Preferred = 'asap' | 'today_evening' | 'tomorrow_morning' | 'tomorrow_evening';

export interface Photo { url: string; path: string }
export interface Location { text: string; lat: number | null; lng: number | null }
export interface TimelineItem { type: string; at: Ts; by: string; byName: string; note?: string }
export interface Decline { technicianId: string; name: string; reason: string; at: Ts }

export interface WorkOrder {
  id: string;
  number: string;
  source: 'app' | 'phone';
  category: Category;
  description: string;
  priority: 'normal' | 'urgent';
  preferredTime: Preferred;
  location: Location;
  photos: Photo[];
  customerPhone: string;
  customerName: string;
  status: OrderStatus;
  technicianId: string | null;
  technicianName: string | null;
  technicianPhone: string | null;
  supervisorId: string | null;
  supervisorName: string | null;
  acceptDeadline: Ts | null;
  notifyCustomer: boolean;
  declineHistory: Decline[];
  timeline: TimelineItem[];
  createdAt: Ts | null;
  updatedAt: Ts | null;
}

export interface Staff {
  id: string;
  empId: string;
  name: string;
  phone: string;
  role: Exclude<Role, 'customer'>;
  specialties: Category[];
  active: boolean;
  availability: 'available' | 'busy' | 'off';
  rating: number | null;
}

export interface Address { label: string; text: string; lat: number | null; lng: number | null }

export interface Customer {
  id: string;
  phone: string;
  name: string;
  type: 'individual' | 'company';
  vatNumber?: string;
  addresses: Address[];
}

export interface Company {
  nameAr: string;
  nameEn: string;
  tagline: string;
  crNumber: string;
  vatNumber: string;
  address: string;
  phone: string;
  logoUrl: string;
}
