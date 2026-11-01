import { collection, limit, orderBy, query, where } from '@react-native-firebase/firestore';
import { db } from './fb';
import { useLive } from './hooks';
import type { Staff, WorkOrder } from './types';

export const useCustomerOrders = (phone: string | null | undefined) =>
  useLive<WorkOrder>(
    () => (phone ? query(collection(db, 'workOrders'), where('customerPhone', '==', phone), orderBy('createdAt', 'desc'), limit(50)) : null),
    [phone],
  );

export const useTechOrders = (uid: string | null | undefined) =>
  useLive<WorkOrder>(
    () => (uid ? query(collection(db, 'workOrders'), where('technicianId', '==', uid), orderBy('updatedAt', 'desc'), limit(40)) : null),
    [uid],
  );

/** آخر البلاغات للمشرف (التصفية تتم في الشاشة) */
export const useAllOrders = () =>
  useLive<WorkOrder>(() => query(collection(db, 'workOrders'), orderBy('createdAt', 'desc'), limit(200)), []);

export const useTechnicians = () =>
  useLive<Staff>(() => query(collection(db, 'staff'), where('role', '==', 'technician'), where('active', '==', true)), []);
