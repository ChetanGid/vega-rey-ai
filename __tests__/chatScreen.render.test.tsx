/**
 * Smoke test for the symptom "nothing is seen in the UI": mounts the chat
 * screen for real and asserts the empty state, composer and send button are
 * on screen, then that sending a message streams a reply into the thread.
 *
 * Note: in @testing-library/react-native v14 both render and fireEvent are
 * async and must be awaited.
 */
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ChatScreen } from '@/features/chat/screens/ChatScreen';
import { useChatStore } from '@/store/chatStore';
import { ThemeProvider } from '@/theme/ThemeProvider';

// No SQLite in the test environment; the stores fall back to memory.
jest.mock('@/db/sqlite', () => ({
  persistenceAvailable: false,
  initStorage: jest.fn(async () => {}),
  getDb: jest.fn(() => Promise.reject(new Error('no db in tests'))),
  resetDb: jest.fn(async () => {}),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), back: jest.fn() }),
  usePathname: () => '/chat/t1',
  useNavigation: () => ({ openDrawer: jest.fn(), closeDrawer: jest.fn() }),
}));

// Haptics touch a native motor; nothing to assert and it outlives the test.
jest.mock('@/lib/haptics', () => ({
  haptics: { tap: jest.fn(), send: jest.fn(), done: jest.fn(), warn: jest.fn() },
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const renderChat = (threadId: string) =>
  render(
    <ThemeProvider>
      <ChatScreen threadId={threadId} onOpenDrawer={jest.fn()} />
    </ThemeProvider>
  );

describe('ChatScreen', () => {
  // A reply streams for several seconds; stop it so it cannot outlive the test.
  afterEach(async () => {
    useChatStore.getState().abort();
    await waitFor(() => expect(useChatStore.getState().streaming).toBeNull());
  });

  it('renders the empty state, the composer and the header controls', async () => {
    const view = await renderChat('t_empty');

    expect(await view.findByText('Vega Rey')).toBeTruthy();
    expect(view.getByText('Ask anything.')).toBeTruthy();
    expect(view.getByText('Explain a hard idea simply')).toBeTruthy();
    expect(view.getByLabelText('Message input')).toBeTruthy();
    expect(view.getByLabelText('Send message')).toBeTruthy();
    expect(view.getByLabelText('Open recent chats')).toBeTruthy();
    expect(view.getByLabelText('New chat')).toBeTruthy();
  });

  it('shows the sent message and streams a reply back', async () => {
    const view = await renderChat('t_send');

    const input = await view.findByLabelText('Message input');
    await fireEvent.changeText(input, 'hello there');
    await fireEvent.press(view.getByLabelText('Send message'));

    // The user's turn appears immediately, and the empty state gives way.
    // Queried by label, because the thread is also titled from this first
    // message, so the text itself now appears in the header too.
    expect(await view.findByLabelText('You said: hello there')).toBeTruthy();

    // That titling is the behaviour worth asserting.
    expect(view.getAllByText('hello there').length).toBeGreaterThan(1);

    // Mock mode streams the reply in; findBy* retries until it lands.
    expect(await view.findByText(/mock mode/i, {}, { timeout: 15000 })).toBeTruthy();
  }, 30000);
});
