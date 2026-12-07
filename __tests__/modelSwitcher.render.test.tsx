/**
 * The model button in the composer: it shows the current model, opens the
 * list, switches, and leaves whatever you were typing alone.
 */
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { DEFAULT_MODEL } from '@/config/constants';
import { MODELS, modelLabel } from '@/config/models';
import { ChatScreen } from '@/features/chat/screens/ChatScreen';
import { useChatStore } from '@/store/chatStore';
import { useSettingsStore } from '@/store/settingsStore';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('@/db/sqlite', () => ({
  persistenceAvailable: false,
  initStorage: jest.fn(async () => {}),
  getDb: jest.fn(() => Promise.reject(new Error('no db in tests'))),
  resetDb: jest.fn(async () => {}),
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

jest.mock('@/lib/attachmentFiles', () => ({
  fileStorageAvailable: true,
  attachmentUri: (attachment: { path: string }) => `file:///attachments/${attachment.path}`,
  safeFileName: (id: string, name: string) => `${id}-${name}`,
  storeAttachmentFile: jest.fn(async (_uri: string, fileName: string) => ({
    path: fileName,
    stored: true,
  })),
  deleteAttachmentFiles: jest.fn(),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), back: jest.fn() }),
  usePathname: () => '/chat/t1',
  useNavigation: () => ({ openDrawer: jest.fn(), closeDrawer: jest.fn() }),
}));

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

const [FIRST, SECOND, THIRD] = MODELS;

describe('model switcher in the composer', () => {
  beforeEach(() => {
    useSettingsStore.setState({ model: DEFAULT_MODEL });
  });

  afterEach(async () => {
    useChatStore.getState().abort();
    await waitFor(() => expect(useChatStore.getState().streaming).toBeNull());
  });

  it('shows the current model on the button, spelled out in full', async () => {
    const view = await renderChat('t_model');

    const button = await view.findByLabelText('Change model');
    expect(button).toBeTruthy();
    // The whole point of the two-row bar: the name is not abbreviated.
    expect(view.getByText(FIRST.label)).toBeTruthy();
  });

  it('lists every model, with its one-line description', async () => {
    const view = await renderChat('t_list');

    await fireEvent.press(await view.findByLabelText('Change model'));

    for (const model of MODELS) {
      expect(await view.findByLabelText(model.label)).toBeTruthy();
      expect(view.getByText(model.hint)).toBeTruthy();
    }
  });

  it('switches the model and updates the button', async () => {
    const view = await renderChat('t_switch');

    await fireEvent.press(await view.findByLabelText('Change model'));
    await fireEvent.press(await view.findByLabelText(THIRD.label));

    await waitFor(() => expect(useSettingsStore.getState().model).toBe(THIRD.id));
    expect(await view.findByText(THIRD.label)).toBeTruthy();
  });

  it('keeps a half-written message when the model changes', async () => {
    const view = await renderChat('t_draft');

    const input = await view.findByLabelText('Message input');
    await fireEvent.changeText(input, 'half a thought');

    await fireEvent.press(view.getByLabelText('Change model'));
    await fireEvent.press(await view.findByLabelText(SECOND.label));

    await waitFor(() => expect(useSettingsStore.getState().model).toBe(SECOND.id));
    // Losing the draft to a settings change would be the obvious way to get
    // this wrong, since both live in the composer.
    expect(view.getByLabelText('Message input').props.value).toBe('half a thought');
  });

  it('opens the attachment menu and the model menu separately', async () => {
    const view = await renderChat('t_menus');

    await fireEvent.press(await view.findByLabelText('Change model'));
    expect(await view.findByLabelText(FIRST.label)).toBeTruthy();
    // The model menu must not also be showing attachment choices.
    expect(view.queryByLabelText('Photos')).toBeNull();

    await fireEvent.press(view.getByLabelText('Close model menu'));
    await fireEvent.press(view.getByLabelText('Add attachment'));

    expect(await view.findByLabelText('Photos')).toBeTruthy();
    expect(view.queryByLabelText(THIRD.label)).toBeNull();
  });
});

describe('the model list', () => {
  it('starts with the model the app defaults to', () => {
    // Settings and the composer both read MODELS; if the default were not in
    // it, the button would fall back to showing a raw id.
    expect(MODELS.some((model) => model.id === DEFAULT_MODEL)).toBe(true);
    expect(modelLabel(DEFAULT_MODEL)).not.toBe(DEFAULT_MODEL);
  });

  it('falls back to the raw id for a model it does not know', () => {
    expect(modelLabel('vega-rey-2-unreleased')).toBe('vega-rey-2-unreleased');
  });
});
