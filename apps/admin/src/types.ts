import type { Timestamp } from 'firebase/firestore';

export interface Order {
  id: string; number: string; category: string; description: string; priority: string; status: string; source: string;
  customerName: string; customerPhone: string; technicianName: string | null; supervisorName: string | null;
  location: { text: string; lat: number | null; lng: number | null };
  timeline: { type: string; at: Timestamp; byName: string; note?: string }[];
  declineHistory?: { name: string; reason: string }[];
  createdAt: Timestamp | null;
}
export interface StaffMember {
  id: string; empId: string; name: string; phone: string; role: string; specialties: string[]; active: boolean; availability: string;
}
export interface Customer { id: string; phone: string; name: string; type: string; vatNumber?: string; source: string; createdAt: Timestamp | null }
export interface Service { id: string; nameAr: string; category: string; price: number; unit: string; active: boolean }
