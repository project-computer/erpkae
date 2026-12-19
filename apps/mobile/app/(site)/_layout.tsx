import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs } from '../../components/WorkspaceTabs';

export default function SiteLayout() {
  return (
    <WorkspaceTabs title="Site" account="Somchai">
      <Tabs.Screen name="request" options={{ title: 'Request' }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
    </WorkspaceTabs>
  );
}
