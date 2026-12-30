import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs, tabIcon } from '../../components/WorkspaceTabs';

export default function StockLayout() {
  return (
    <WorkspaceTabs title="คลังสินค้า" account="นิรันดร์ พ. · คลังสินค้า" role="warehouse">
      <Tabs.Screen name="queue" options={{ title: 'คิวจ่าย', tabBarIcon: tabIcon('inbox') }} />
      <Tabs.Screen
        name="inventory"
        options={{ title: 'คลังวัสดุ', tabBarIcon: tabIcon('box') }}
      />
    </WorkspaceTabs>
  );
}
