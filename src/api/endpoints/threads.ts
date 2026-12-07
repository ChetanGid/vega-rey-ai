import { request } from '../client';
import { threadSummarySchema } from '../schemas';
import type { Thread } from '@/features/chat/types';

/**
 * Server-side thread sync. The app works entirely from local SQLite, so these
 * are only needed once you want threads to follow the user across devices.
 */
export const threadsApi = {
  async list(): Promise<Thread[]> {
    const data = await request<unknown[]>('/v1/threads');
    return data.map((row) => threadSummarySchema.parse(row));
  },

  async remove(id: string): Promise<void> {
    await request(`/v1/threads/${id}`, { method: 'DELETE' });
  },
};
