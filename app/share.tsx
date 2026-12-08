import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { ShareScreen } from '@/features/share/screens/ShareScreen';

export default function ShareRoute() {
  const { text } = useLocalSearchParams<{ text?: string | string[] }>();
  return <ShareScreen raw={text} />;
}
