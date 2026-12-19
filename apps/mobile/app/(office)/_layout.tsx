import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs } from '../../components/WorkspaceTabs';

export default function OfficeLayout() {
  return (
    <WorkspaceTabs title="Office" account="Ploy">
      <Tabs.Screen name="scope" options={{ title: 'Scope' }} />
      <Tabs.Screen name="catalog" options={{ title: 'Catalog' }} />
    </WorkspaceTabs>
  );
}
