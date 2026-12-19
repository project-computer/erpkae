import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs } from '../../components/WorkspaceTabs';

export default function StockLayout() {
  return (
    <WorkspaceTabs title="Stock" account="Niran">
      <Tabs.Screen name="queue" options={{ title: 'Queue' }} />
      <Tabs.Screen name="inventory" options={{ title: 'Inventory' }} />
    </WorkspaceTabs>
  );
}
