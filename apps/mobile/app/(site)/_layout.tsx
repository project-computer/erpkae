import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs, tabIcon } from '../../components/WorkspaceTabs';

export default function SiteLayout() {
  return (
    <WorkspaceTabs title="หน้างาน" role="engineer">
      <Tabs.Screen name="request" options={{ title: 'เบิกวัสดุ', tabBarIcon: tabIcon('cart') }} />
      <Tabs.Screen
        name="progress"
        options={{ title: 'ความคืบหน้า', tabBarIcon: tabIcon('progress') }}
      />
    </WorkspaceTabs>
  );
}
