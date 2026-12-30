import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs, tabIcon } from '../../components/WorkspaceTabs';

export default function OfficeLayout() {
  return (
    <WorkspaceTabs title="ออฟฟิศ" account="พลอย ศ. · ออฟฟิศ & BOQ" role="office">
      <Tabs.Screen
        name="scope"
        options={{ title: 'ขอบเขตงาน', tabBarIcon: tabIcon('clipboard') }}
      />
      <Tabs.Screen
        name="catalog"
        options={{ title: 'แคตตาล็อก', tabBarIcon: tabIcon('catalog') }}
      />
    </WorkspaceTabs>
  );
}
