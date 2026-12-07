/**
 * The models the picker offers. Replace with whatever the backend exposes.
 * Shared by the composer's model button and Settings, so the two can never
 * drift apart.
 */
export const MODELS = [
  { id: 'vega-rey-1', label: 'Vega Rey 1', hint: 'Balanced, everyday' },
  { id: 'vega-rey-1-fast', label: 'Vega Rey 1 Fast', hint: 'Quicker, lighter' },
  { id: 'vega-rey-1-pro', label: 'Vega Rey 1 Pro', hint: 'Deeper reasoning' },
] as const;

export type Model = (typeof MODELS)[number];

/**
 * Falls back to the raw id, so a model the backend adds before this list knows
 * about it still shows something rather than an empty button.
 */
export function modelLabel(id: string): string {
  return MODELS.find((model) => model.id === id)?.label ?? id;
}
