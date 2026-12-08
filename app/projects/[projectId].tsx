import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { ProjectScreen } from '@/features/projects/screens/ProjectScreen';

export default function ProjectRoute() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  return <ProjectScreen projectId={projectId} />;
}
