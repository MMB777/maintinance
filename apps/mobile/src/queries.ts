import { useLive } from './hooks';
import { toOrder, toStaff } from './rows';
import { rows, supabase } from './supabase';
import type { Staff, WorkOrder } from './types';

const ORDERS = 'work_orders';

export const useCustomerOrders = (phone: string | null | undefined) =>
  useLive<WorkOrder>(
    ORDERS,
    phone
      ? async () => rows(await supabase.from(ORDERS).select('*').eq('customer_phone', phone).order('created_at', { ascending: false }).limit(50)).map(toOrder)
      : null,
    [phone],
  );

export const useTechOrders = (uid: string | null | undefined) =>
  useLive<WorkOrder>(
    ORDERS,
    uid
      ? async () => rows(await supabase.from(ORDERS).select('*').eq('technician_id', uid).order('updated_at', { ascending: false }).limit(40)).map(toOrder)
      : null,
    [uid],
  );

/** آخر البلاغات للمشرف (التصفية تتم في الشاشة) */
export const useAllOrders = () =>
  useLive<WorkOrder>(
    ORDERS,
    async () => rows(await supabase.from(ORDERS).select('*').order('created_at', { ascending: false }).limit(200)).map(toOrder),
    [],
  );

/** بلاغ واحد يتحدث تلقائيًا */
export function useOrder(id: string | null | undefined) {
  const s = useLive<WorkOrder>(
    ORDERS,
    id ? async () => rows(await supabase.from(ORDERS).select('*').eq('id', id).limit(1)).map(toOrder) : null,
    [id],
    id ? `id=eq.${id}` : undefined,
  );
  return { loading: s.loading, data: s.items[0] ?? null };
}

export const useTechnicians = () =>
  useLive<Staff>(
    'profiles',
    async () => rows(await supabase.from('profiles').select('*').eq('role', 'technician').eq('active', true).order('name')).map(toStaff),
    [],
  );
