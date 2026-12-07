import { useLocalSearchParams, useNavigation } from 'expo-router';
import type { DrawerNavigationProp } from 'expo-router/drawer';
import React, { useCallback } from 'react';

import { ChatScreen } from '@/features/chat/screens/ChatScreen';

export default function ChatRoute() {
  const { threadId } = useLocalSearchParams<{ threadId: string }>();
  const navigation = useNavigation<DrawerNavigationProp<Record<string, undefined>>>();

  const openDrawer = useCallback(() => navigation.openDrawer(), [navigation]);

  if (!threadId) return null;

  return <ChatScreen threadId={threadId} onOpenDrawer={openDrawer} />;
}
