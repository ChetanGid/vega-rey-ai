/**
 * The + button: opening the menu, picking a photo, removing it again, and
 * sending a message that is nothing but an attachment.
 *
 * Both pickers and the file-copy layer are mocked — they open OS UI and touch
 * the real file system, neither of which exists here.
 */
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import React from 'react';

import { ChatScreen } from '@/features/chat/screens/ChatScreen';
import { deleteAttachmentFiles } from '@/lib/attachmentFiles';
import { ATTACHMENTS } from '@/config/constants';
import { useChatStore } from '@/store/chatStore';
import { useThreadStore } from '@/store/threadStore';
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

// Stands in for the copy into app storage; `stored: true` is what the real one
// returns on success.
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

const launchImageLibraryAsync = ImagePicker.launchImageLibraryAsync as jest.Mock;
const getDocumentAsync = DocumentPicker.getDocumentAsync as jest.Mock;
const deleteFiles = deleteAttachmentFiles as jest.Mock;

const photo = (overrides: Record<string, unknown> = {}) => ({
  uri: 'file:///cache/ImagePicker/photo.jpg',
  fileName: 'photo.jpg',
  mimeType: 'image/jpeg',
  fileSize: 120_000,
  width: 1200,
  height: 1600,
  ...overrides,
});

const renderChat = (threadId: string) =>
  render(
    <ThemeProvider>
      <ChatScreen threadId={threadId} onOpenDrawer={jest.fn()} />
    </ThemeProvider>
  );

/** Opens the + menu and taps one of its three choices. */
const chooseFromAttachMenu = async (
  // render() is async in @testing-library/react-native v14, so the view is the
  // awaited result, not the promise.
  view: Awaited<ReturnType<typeof renderChat>>,
  option: 'Photos' | 'Camera' | 'Files'
) => {
  await fireEvent.press(await view.findByLabelText('Add attachment'));
  await fireEvent.press(await view.findByLabelText(option));
};

describe('composer attachments', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useThreadStore.setState({ threads: [] });
  });

  afterEach(async () => {
    useChatStore.getState().abort();
    await waitFor(() => expect(useChatStore.getState().streaming).toBeNull());
  });

  it('offers photos, camera and files behind the + button', async () => {
    const view = await renderChat('t_menu');

    await fireEvent.press(await view.findByLabelText('Add attachment'));

    expect(await view.findByLabelText('Photos')).toBeTruthy();
    expect(view.getByLabelText('Camera')).toBeTruthy();
    expect(view.getByLabelText('Files')).toBeTruthy();
  });

  it('stages a picked photo as a removable chip', async () => {
    launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [photo()] });
    const view = await renderChat('t_pick');

    await chooseFromAttachMenu(view, 'Photos');

    expect(await view.findByLabelText('Remove photo.jpg')).toBeTruthy();

    await fireEvent.press(view.getByLabelText('Remove photo.jpg'));
    await waitFor(() => expect(view.queryByLabelText('Remove photo.jpg')).toBeNull());

    // Dropped before sending, so nothing refers to the copy any more.
    expect(deleteFiles).toHaveBeenCalledWith([
      expect.objectContaining({ name: 'photo.jpg', stored: true }),
    ]);
  });

  it('stages a picked document with its size', async () => {
    getDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [
        {
          uri: 'file:///cache/DocumentPicker/budget.pdf',
          name: 'budget.pdf',
          mimeType: 'application/pdf',
          size: 2_400_000,
          lastModified: Date.now(),
        },
      ],
    });
    const view = await renderChat('t_doc');

    await chooseFromAttachMenu(view, 'Files');

    expect(await view.findByLabelText('Remove budget.pdf')).toBeTruthy();
    expect(view.getByText('2.4 MB')).toBeTruthy();
  });

  it('stages nothing when the picker is cancelled', async () => {
    launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
    const view = await renderChat('t_cancel');

    await chooseFromAttachMenu(view, 'Photos');

    await waitFor(() => expect(launchImageLibraryAsync).toHaveBeenCalled());
    expect(view.queryByLabelText('Remove photo.jpg')).toBeNull();
  });

  it('refuses a file over the size cap and says so', async () => {
    launchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [photo({ fileSize: ATTACHMENTS.maxBytes + 1 })],
    });
    const view = await renderChat('t_big');

    await chooseFromAttachMenu(view, 'Photos');

    expect(await view.findByText(/over 20 MB/i)).toBeTruthy();
    expect(view.queryByLabelText('Remove photo.jpg')).toBeNull();
  });

  it('sends a photo with no text typed, and titles the thread for it', async () => {
    launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [photo()] });
    const view = await renderChat('t_send_photo');

    await chooseFromAttachMenu(view, 'Photos');
    await view.findByLabelText('Remove photo.jpg');

    // Send is live on the attachment alone — no caption required.
    await fireEvent.press(view.getByLabelText('Send message'));

    // The bubble announces what went out, since there is no text to read.
    expect(await view.findByLabelText('You sent: Photo')).toBeTruthy();

    // And the composer is empty again.
    expect(view.queryByLabelText('Remove photo.jpg')).toBeNull();

    // Emptying the composer must NOT delete the files: the message that just
    // went out is the only thing pointing at them, and a thread reopened later
    // would show a broken thumbnail.
    expect(deleteFiles).not.toHaveBeenCalled();

    await waitFor(() =>
      expect(useThreadStore.getState().threads.find((t) => t.id === 't_send_photo')?.title).toBe(
        'Photo'
      )
    );
  });
});
