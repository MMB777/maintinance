import { AppTabs } from '../../../src/tabs';

export default function SupervisorTabs() {
  return (
    <AppTabs
      tabs={[
        { name: 'home', title: 'الرئيسية', icon: 'home' },
        { name: 'orders', title: 'البلاغات', icon: 'clipboard' },
        { name: 'account', title: 'حسابي', icon: 'user' },
      ]}
    />
  );
}
