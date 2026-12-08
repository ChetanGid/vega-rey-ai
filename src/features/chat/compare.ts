import { MODELS } from '@/config/models';

/**
 * A candidate answer in a comparison. Lives in memory only: nothing is written
 * to the database until one of them is kept.
 */
export type Candidate = {
  model: string;
  text: string;
  /** Milliseconds from the request to this candidate finishing. */
  elapsedMs: number | null;
  status: 'streaming' | 'complete' | 'error';
  error: string | null;
};

export type Comparison = {
  threadId: string;
  /** The question, held here rather than saved — see chatStore.sendCompared. */
  prompt: string;
  attachmentIds: string[];
  askedAt: number;
  candidates: Candidate[];
};

/**
 * The model to compare against, given the one in use.
 *
 * The next one in the list, wrapping round. A fixed pair would be wrong for
 * whichever model the person actually works in, and asking them to choose two
 * every time is a dialog in the way of a comparison.
 */
export function partnerModel(current: string): string | null {
  if (MODELS.length < 2) return null;
  const index = MODELS.findIndex((model) => model.id === current);
  if (index === -1) return MODELS[0].id === current ? MODELS[1].id : MODELS[0].id;
  return MODELS[(index + 1) % MODELS.length].id;
}

/** True once every candidate has stopped, however it ended. */
export function comparisonSettled(comparison: Comparison): boolean {
  return comparison.candidates.every((candidate) => candidate.status !== 'streaming');
}

/** Candidates that produced something worth keeping. */
export function keepableCandidates(comparison: Comparison): Candidate[] {
  return comparison.candidates.filter(
    (candidate) => candidate.status === 'complete' && candidate.text.trim().length > 0
  );
}
