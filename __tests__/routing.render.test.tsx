/**
 * Mounts the real file-based route tree and checks that /chat/<id> actually
 * renders the chat UI.
 *
 * This is the test that would have caught the blank screen: expo-router v6
 * renders only screens declared in a drawer/tabs layout, so dropping the
 * <Drawer.Screen name="chat/[threadId]" /> declaration leaves the navigator
 * empty with the app otherwise building and bundling fine.
 */
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

jest.mock('@/db/sqlite', () => ({
  persistenceAvailable: false,
  initStorage: jest.fn(async () => {}),
  getDb: jest.fn(() => Promise.reject(new Error('no db in tests'))),
  resetDb: jest.fn(async () => {}),
}));

jest.mock('@/lib/haptics', () => ({
  haptics: { tap: jest.fn(), send: jest.fn(), done: jest.fn(), warn: jest.fn() },
}));

/**
 * Mounting the whole route tree is slow — four navigators, the font gate and
 * the real screens — and it was timing out on the 5s default once another
 * suite was competing for the CPU. The assertions here are about what renders,
 * never about how fast, so the budget is generous on purpose.
 */
jest.setTimeout(30_000);

describe('routing', () => {
  it('renders the chat screen at /chat/<threadId>', async () => {
    await renderRouter('app', { initialUrl: '/chat/t_route' });

    expect(screen).toHavePathname('/chat/t_route');

    // The drawer navigator renders its declared screen, not an empty shell.
    expect(await screen.findByLabelText('Message input')).toBeTruthy();
    expect(screen.getByLabelText('Send message')).toBeTruthy();
    expect(screen.getByLabelText('Open recent chats')).toBeTruthy();
  });

  it('sends the root path to a chat screen', async () => {
    await renderRouter('app', { initialUrl: '/' });

    // app/index.tsx opens or resumes a thread, so "/" lands on a chat screen.
    expect(await screen.findByLabelText('Message input')).toBeTruthy();
    expect(screen.getByLabelText('Send message')).toBeTruthy();
  });

  /**
   * Pressing a drawer item calls navigation.closeDrawer(). That method only
   * exists on the drawer's own navigation object, which the navigator passes to
   * drawerContent — reaching for useNavigation() in there resolves to the
   * PARENT navigator and throws "undefined is not a function" on press.
   */
  it('navigates from a drawer item without throwing', async () => {
    await renderRouter('app', { initialUrl: '/chat/t_drawer' });

    await fireEvent.press(await screen.findByLabelText('Settings'));

    expect(screen).toHavePathname('/settings');
  });

  it('starts a new chat from the drawer without throwing', async () => {
    await renderRouter('app', { initialUrl: '/chat/t_drawer2' });

    await fireEvent.press(await screen.findByLabelText('Start a new chat'));

    expect(screen.getByLabelText('Message input')).toBeTruthy();
  });
});
