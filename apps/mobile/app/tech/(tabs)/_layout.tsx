import { AppTabs } from '../../../src/tabs';

export default function TechTabs() {
  return (
    <AppTabs
      tabs={[
        { name: 'home', title: 'مهامي', icon: 'home' },
        { name: 'account', title: 'حسابي', icon: 'user' },
      ]}
    />
  );
}
