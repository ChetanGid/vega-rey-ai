import { z } from 'zod';

/** Shapes we accept from the backend. Kept loose so the UI never crashes on an extra field. */
export const streamChunkSchema = z.object({
  delta: z.string().optional(),
  text: z.string().optional(),
  content: z.string().optional(),
  done: z.boolean().optional(),
  error: z.string().optional(),
  choices: z
    .array(z.object({ delta: z.object({ content: z.string().optional() }).optional() }))
    .optional(),
});

export type StreamChunk = z.infer<typeof streamChunkSchema>;

/** Pulls the text out of whichever field the backend used. */
export function textFromChunk(chunk: StreamChunk): string {
  return (
    chunk.delta ??
    chunk.text ??
    chunk.content ??
    chunk.choices?.[0]?.delta?.content ??
    ''
  );
}

export const threadSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  preview: z.string().default(''),
  createdAt: z.number(),
  updatedAt: z.number(),
  pinned: z.boolean().default(false),
  // A server that has never heard of projects or branches still parses.
  projectId: z.string().nullable().default(null),
  branchedFromId: z.string().nullable().default(null),
});
