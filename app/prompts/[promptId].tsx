import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { PromptScreen } from '@/features/prompts/screens/PromptScreen';

export default function PromptRoute() {
  const { promptId } = useLocalSearchParams<{ promptId: string }>();
  return <PromptScreen promptId={promptId} />;
}
