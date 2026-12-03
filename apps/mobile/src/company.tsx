import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toCompany } from './rows';
import { supabase } from './supabase';
import type { Company } from './types';

const DEFAULT: Company = {
  nameAr: 'شركة رازا المحدودة', nameEn: 'RAZA CO. LTD', tagline: 'خدمات الصيانة والتشغيل',
  crNumber: '', vatNumber: '', address: '', phone: '', logoUrl: '',
};
const Ctx = createContext<Company>(DEFAULT);

/** اسم الشركة وشعارها يُقرآن من الإعدادات (تتغير من لوحة الإدارة دون تحديث التطبيق) */
export function CompanyProvider({ children }: { children: ReactNode }) {
  const [company, setCompany] = useState<Company>(DEFAULT);
  useEffect(() => {
    const load = () =>
      supabase.from('company_settings').select('*').eq('id', 1).maybeSingle()
        .then(({ data }) => data && setCompany({ ...DEFAULT, ...toCompany(data) }), () => {});
    load();
    const ch = supabase
      .channel('company')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'company_settings' }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);
  return <Ctx.Provider value={company}>{children}</Ctx.Provider>;
}
export const useCompany = () => useContext(Ctx);
