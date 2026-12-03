import { rows, supabase } from './sb';
import type { Customer, Order, Service, StaffMember } from './types';

// قراءة الجداول وتحويلها إلى الشكل المستخدم في الصفحات
type R = Record<string, any>;

const toOrder = (r: R): Order => ({
  id: r.id, number: r.number, category: r.category, description: r.description, priority: r.priority, status: r.status, source: r.source,
  customerName: r.customer_name, customerPhone: r.customer_phone, technicianName: r.technician_name, supervisorName: r.supervisor_name,
  location: { text: '', lat: null, lng: null, ...(r.location ?? {}) }, timeline: r.timeline ?? [], declineHistory: r.decline_history ?? [],
  createdAt: r.created_at,
});
const toStaff = (r: R): StaffMember => ({
  id: r.id, empId: r.emp_id, name: r.name, phone: r.phone, role: r.role, specialties: r.specialties ?? [], active: r.active, availability: r.availability,
});
const toCustomer = (r: R): Customer => ({
  id: r.phone, phone: r.phone, name: r.name, type: r.type, vatNumber: r.vat_number, source: r.source, createdAt: r.created_at,
});
const toService = (r: R): Service => ({
  id: r.id, nameAr: r.name_ar, category: r.category, price: Number(r.price), unit: r.unit, active: r.active,
});

export const fetchOrders = (n: number) => async () =>
  rows(await supabase.from('work_orders').select('*').order('created_at', { ascending: false }).limit(n)).map(toOrder);
export const fetchStaff = async () => rows(await supabase.from('profiles').select('*')).map(toStaff);
export const fetchCustomers = async () =>
  rows(await supabase.from('customers').select('*').order('created_at', { ascending: false }).limit(2000)).map(toCustomer);
export const fetchServices = async () => rows(await supabase.from('services').select('*')).map(toService);
