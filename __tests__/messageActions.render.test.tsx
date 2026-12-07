/**
 * The actions under an assistant reply are glyphs, with no visible text.
 *
 * That makes accessibilityLabel the only thing a screen reader has to announce
 * them. Dropping it would leave two unlabelled buttons and nothing visible on
 * screen would look wrong, so it is worth holding in place with a test.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { AssistantMessage } from '@/features/chat/components/AssistantMessage';
import { ThemeProvider } from '@/theme/ThemeProvider';
import type { Message } from '@/features/chat/types';

// `mock` prefix required: jest hoists the factory above every other statement,
// so only names it can prove are uninitialised-safe may be referenced.
const mockCopyText = jest.fn();
jest.mock('@/lib/clipboard', () => ({ copyText: (text: string) => mockCopyText(text) }));

const reply: Message = {
  id: 'm1',
  threadId: 't1',
  role: 'assistant',
  text: 'Three things, in this order.',
  attachments: [],
  createdAt: 0,
  status: 'complete',
};

const renderReply = (onRetry?: () => void) =>
  render(
    <ThemeProvider>
      <AssistantMessage message={reply} onRetry={onRetry} />
    </ThemeProvider>
  );

beforeEach(() => mockCopyText.mockClear());

describe('message actions', () => {
  it('announces both actions by name', async () => {
    await renderReply(jest.fn());

    expect(screen.getByLabelText('Copy')).toBeTruthy();
    expect(screen.getByLabelText('Try again')).toBeTruthy();
  });

  it('copies the reply text', async () => {
    await renderReply(jest.fn());

    fireEvent.press(screen.getByLabelText('Copy'));

    expect(mockCopyText).toHaveBeenCalledWith('Three things, in this order.');
  });

  it('retries on request', async () => {
    const onRetry = jest.fn();
    await renderReply(onRetry);

    fireEvent.press(screen.getByLabelText('Try again'));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('offers no retry on anything but the last reply', async () => {
    await renderReply(undefined);

    expect(screen.queryByLabelText('Try again')).toBeNull();
    expect(screen.getByLabelText('Copy')).toBeTruthy();
  });
});
