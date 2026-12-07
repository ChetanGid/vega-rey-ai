export type Role = 'user' | 'assistant';

export type MessageStatus = 'complete' | 'streaming' | 'error' | 'aborted';

/** Images get a thumbnail in the bubble; everything else gets a named chip. */
export type AttachmentKind = 'image' | 'file';

export type Attachment = {
  id: string;
  kind: AttachmentKind;
  /** Shown in the UI — the original file name when the picker reported one. */
  name: string;
  mimeType: string | null;
  /** Bytes, when the picker reported a size. */
  size: number | null;
  /** Pixels, images only, so a thumbnail can keep its aspect ratio. */
  width: number | null;
  height: number | null;
  /**
   * Where the bytes live.
   *
   * `stored: true` — this app owns a copy under its attachments directory and
   * `path` is the file name inside it. The absolute URI is rebuilt on each read
   * rather than saved, because iOS can move the app container between launches,
   * which would turn a saved absolute path into a dead link.
   *
   * `stored: false` — `path` is a URI owned by someone else and good only for
   * this session: the web preview, which has no file system.
   */
  path: string;
  stored: boolean;
};

export type Message = {
  id: string;
  threadId: string;
  role: Role;
  text: string;
  attachments: Attachment[];
  createdAt: number;
  status: MessageStatus;
};

export type Thread = {
  id: string;
  title: string;
  /** Tail of the last message, shown as the second line in the recents list. */
  preview: string;
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
};

export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };
