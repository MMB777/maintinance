import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { doc, onSnapshot } from '@react-native-firebase/firestore';
import { db } from './fb';
import type { Company } from './types';

const DEFAULT: Company = {
  nameAr: 'شركة رازا المحدودة', nameEn: 'RAZA CO. LTD', tagline: 'خدمات الصيانة والتشغيل',
  crNumber: '', vatNumber: '', address: '', phone: '', logoUrl: '',
};
const Ctx = createContext<Company>(DEFAULT);

/** اسم الشركة وشعارها يُقرآن من الإعدادات (تتغير من لوحة الإدارة دون تحديث التطبيق) */
export function CompanyProvider({ children }: { children: ReactNode }) {
  const [company, setCompany] = useState<Company>(DEFAULT);
  useEffect(
    () =>
      onSnapshot(
        doc(db, 'settings/company'),
        (s) => s.exists() && setCompany({ ...DEFAULT, ...(s.data() as Partial<Company>) }),
        () => {},
      ),
    [],
  );
  return <Ctx.Provider value={company}>{children}</Ctx.Provider>;
}
export const useCompany = () => useContext(Ctx);
