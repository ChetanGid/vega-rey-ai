import { Redirect } from 'expo-router';
import React, { useState } from 'react';

import { createId } from '@/lib/id';
import { useThreadStore } from '@/store/threadStore';

/**
 * Entry point: continue the most recent chat, or open a fresh one.
 *
 * The id is minted in a lazy useState initializer, which runs once and has no
 * side effects — createId is pure, and the thread row itself is only written
 * when the first message is sent. Doing this in an effect would setState during
 * the effect body and cascade an extra render.
 */
export default function Index() {
  const [threadId] = useState(
    () => useThreadStore.getState().threads[0]?.id ?? createId('thr')
  );

  return <Redirect href={{ pathname: '/chat/[threadId]', params: { threadId } }} />;
}
