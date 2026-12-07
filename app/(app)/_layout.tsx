import { usePathname } from 'expo-router';
import { Drawer, type DrawerContentComponentProps } from 'expo-router/drawer';
import React, { useCallback } from 'react';
import { useWindowDimensions } from 'react-native';

import { RecentChatsPanel } from '@/features/threads/components/RecentChatsPanel';
import { useTheme } from '@/theme/useTheme';

/** The recents drawer wraps every chat screen. */
export default function AppLayout() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();

  return (
    <Drawer
      // The navigator hands its own navigation object to drawerContent. Pass it
      // through: useNavigation() in here would resolve to the PARENT navigator,
      // which has no closeDrawer, so closing would throw "undefined is not a
      // function". Opening works from a drawer screen, where the hook does
      // resolve to the drawer.
      drawerContent={(props) => <DrawerBody {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: {
          backgroundColor: colors.bg,
          width: Math.min(320, width * 0.84),
          borderRightWidth: 0,
        },
        overlayColor: colors.overlay,
        swipeEdgeWidth: 60,
      }}
    >
      {/*
        expo-router v6 only renders screens declared here — an undeclared route
        leaves the navigator empty. The drawer list is custom (RecentChatsPanel),
        so this declaration exists purely to make the route visible.
      */}
      <Drawer.Screen name="chat/[threadId]" />
    </Drawer>
  );
}

function DrawerBody({ navigation }: DrawerContentComponentProps) {
  const pathname = usePathname();
  const close = useCallback(() => navigation.closeDrawer(), [navigation]);

  // "/chat/thr_abc" -> "thr_abc", so the open thread is highlighted in the list.
  const activeThreadId = pathname.startsWith('/chat/') ? pathname.slice('/chat/'.length) : null;

  return <RecentChatsPanel activeThreadId={activeThreadId} onNavigate={close} />;
}
