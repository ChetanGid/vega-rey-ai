import { describeAttachments } from '@/lib/describeAttachments';
import { formatBytes } from '@/lib/formatBytes';
import type { Attachment } from '@/features/chat/types';

const make = (overrides: Partial<Attachment>): Attachment => ({
  id: 'att_1',
  kind: 'image',
  name: 'photo.jpg',
  mimeType: 'image/jpeg',
  size: 1000,
  width: 100,
  height: 100,
  path: 'att_1-photo.jpg',
  stored: true,
  ...overrides,
});

describe('formatBytes', () => {
  it('uses bytes below a kilobyte', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(999)).toBe('999 B');
  });

  it('steps up through decimal units, as the OS pickers do', () => {
    expect(formatBytes(1000)).toBe('1.0 KB');
    expect(formatBytes(20 * 1000 * 1000)).toBe('20 MB');
    expect(formatBytes(2_400_000)).toBe('2.4 MB');
    expect(formatBytes(5_400_000_000)).toBe('5.4 GB');
  });

  it('drops the decimal once the number is big enough not to need it', () => {
    expect(formatBytes(12_300)).toBe('12 KB');
  });

  it('returns null for an unknown size rather than inventing one', () => {
    expect(formatBytes(null)).toBeNull();
    expect(formatBytes(-1)).toBeNull();
    expect(formatBytes(Number.NaN)).toBeNull();
  });
});

describe('describeAttachments', () => {
  it('is empty with nothing attached', () => {
    expect(describeAttachments([])).toBe('');
  });

  it('calls a lone image a photo, and a lone file by its name', () => {
    expect(describeAttachments([make({})])).toBe('Photo');
    expect(describeAttachments([make({ kind: 'file', name: 'budget.pdf' })])).toBe('budget.pdf');
  });

  it('counts a homogeneous set', () => {
    expect(describeAttachments([make({ id: 'a' }), make({ id: 'b' })])).toBe('2 photos');
    expect(
      describeAttachments([
        make({ id: 'a', kind: 'file' }),
        make({ id: 'b', kind: 'file' }),
        make({ id: 'c', kind: 'file' }),
      ])
    ).toBe('3 files');
  });

  it('falls back to a neutral word for a mixed set', () => {
    expect(describeAttachments([make({ id: 'a' }), make({ id: 'b', kind: 'file' })])).toBe(
      '2 attachments'
    );
  });
});
