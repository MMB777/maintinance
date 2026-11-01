import type { ComponentProps } from 'react';
import { Tabs } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { C, font } from './theme';

type TabDef = { name: string; title: string; icon: ComponentProps<typeof Feather>['name'] };

/** شريط التنقل السفلي الموحد */
export function AppTabs({ tabs }: { tabs: TabDef[] }) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { ...font('text', 'bold'), fontSize: 12 },
        tabBarStyle: { borderTopColor: C.border, minHeight: 64, paddingTop: 6 },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color, size }) => <Feather name={t.icon} size={size} color={color} /> }}
        />
      ))}
    </Tabs>
  );
}
