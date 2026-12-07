/** Sortable, collision-resistant id. Prefix keeps ids readable in logs. */
export function createId(prefix: 'thr' | 'msg' | 'att' = 'msg'): string {
  const time = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${time}${rand}`;
}
