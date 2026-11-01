import { AppTabs } from '../../../src/tabs';

export default function CustomerTabs() {
  return (
    <AppTabs
      tabs={[
        { name: 'home', title: 'الرئيسية', icon: 'home' },
        { name: 'reports', title: 'بلاغاتي', icon: 'clipboard' },
        { name: 'account', title: 'حسابي', icon: 'user' },
      ]}
    />
  );
}
