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

/**
 * What actually went to the model for one reply, recorded at send time.
 *
 * Reconstructing this later is impossible: the thread grows, the selected
 * model changes, instructions get edited. Anything shown to the user about a
 * past request has to have been written down when the request was made.
 */
export type SentContext = {
  /** Earlier messages included with the prompt. */
  messageCount: number;
  /** Earlier messages left out because they did not fit. */
  omittedCount: number;
  /**
   * The project instructions, verbatim as they went out, or null for none.
   *
   * Stored in full rather than counted, because the point of showing this is
   * that it can be read. Pointing at the project instead would show whatever
   * the instructions say now, which is not what was sent.
   */
  instructions: string | null;
  /** The project they came from, as it was named then. */
  projectName: string | null;
  /** Attachment names sent. The bytes never leave the device. */
  attachmentNames: string[];
  /** Request to final token, in ms. Null if it never finished. */
  elapsedMs: number | null;
};

export type Message = {
  id: string;
  threadId: string;
  role: Role;
  text: string;
  attachments: Attachment[];
  createdAt: number;
  status: MessageStatus;
  /** Which model produced an assistant turn. Null on user turns and on
   *  anything written before models were recorded per message. */
  model: string | null;
  /** Assistant turns only: what was sent to produce this. */
  context: SentContext | null;
};

export type Thread = {
  id: string;
  title: string;
  /** Tail of the last message, shown as the second line in the recents list. */
  preview: string;
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  /** The project this chat belongs to, whose instructions it inherits. */
  projectId: string | null;
  /** The thread this one was branched from, so the drawer can nest it. */
  branchedFromId: string | null;
};

/** A named set of chats that share one block of instructions. */
export type Project = {
  id: string;
  name: string;
  instructions: string;
  createdAt: number;
  updatedAt: number;
};

export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };
