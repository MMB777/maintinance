import type { Company, Customer, Staff, WorkOrder } from './types';

// تحويل صفوف قاعدة البيانات إلى الشكل المستخدم في الشاشات
type R = Record<string, any>;

export const toOrder = (r: R): WorkOrder => ({
  id: r.id,
  number: r.number,
  source: r.source,
  category: r.category,
  description: r.description,
  priority: r.priority,
  preferredTime: r.preferred_time,
  location: { text: '', lat: null, lng: null, ...(r.location ?? {}) },
  photos: r.photos ?? [],
  customerPhone: r.customer_phone,
  customerName: r.customer_name,
  status: r.status,
  technicianId: r.technician_id,
  technicianName: r.technician_name,
  technicianPhone: r.technician_phone,
  supervisorId: r.supervisor_id,
  supervisorName: r.supervisor_name,
  acceptDeadline: r.accept_deadline,
  notifyCustomer: r.notify_customer,
  declineHistory: r.decline_history ?? [],
  timeline: r.timeline ?? [],
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

export const toStaff = (r: R): Staff => ({
  id: r.id,
  empId: r.emp_id,
  name: r.name,
  phone: r.phone,
  role: r.role,
  specialties: r.specialties ?? [],
  active: r.active,
  availability: r.availability,
  rating: r.rating == null ? null : Number(r.rating),
});

export const toCustomer = (r: R): Customer => ({
  id: r.phone,
  phone: r.phone,
  name: r.name,
  type: r.type,
  vatNumber: r.vat_number,
  addresses: r.addresses ?? [],
});

export const toCompany = (r: R): Company => ({
  nameAr: r.name_ar,
  nameEn: r.name_en,
  tagline: r.tagline,
  crNumber: r.cr_number,
  vatNumber: r.vat_number,
  address: r.address,
  phone: r.phone,
  logoUrl: r.logo_url,
});
