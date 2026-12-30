import { Tabs } from 'expo-router';
import React from 'react';
import { WorkspaceTabs, tabIcon } from '../../components/WorkspaceTabs';

export default function AdminLayout() {
  return (
    <WorkspaceTabs title="ผู้ดูแลระบบ" account="กฤษณ์ ธ. · ผู้ดูแลระบบ" role="admin">
      <Tabs.Screen
        name="overview"
        options={{ title: 'ภาพรวม', tabBarIcon: tabIcon('overview') }}
      />
      <Tabs.Screen
        name="variance"
        options={{ title: 'ควบคุมต้นทุน', tabBarIcon: tabIcon('chart') }}
      />
    </WorkspaceTabs>
  );
}
