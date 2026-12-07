import { request } from '../client';

export const authApi = {
  async exchangeCode(code: string): Promise<{ token: string }> {
    return request('/v1/auth/token', { method: 'POST', body: { code } });
  },
};
