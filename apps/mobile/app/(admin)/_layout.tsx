import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs } from '../../components/WorkspaceTabs';

export default function AdminLayout() {
  return (
    <WorkspaceTabs title="Admin" account="Krit">
      <Tabs.Screen name="overview" options={{ title: 'Overview' }} />
      <Tabs.Screen name="variance" options={{ title: 'Cost Control' }} />
    </WorkspaceTabs>
  );
}
