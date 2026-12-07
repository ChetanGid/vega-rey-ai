import { useCallback, useEffect, useState } from 'react';

import { getAuthToken, setAuthToken } from './tokenStore';

/** Minimal session hook — swap the body for your real auth when the backend lands. */
export function useSession() {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void getAuthToken().then((stored) => {
      setToken(stored);
      setLoading(false);
    });
  }, []);

  const signIn = useCallback(async (next: string) => {
    await setAuthToken(next);
    setToken(next);
  }, []);

  const signOut = useCallback(async () => {
    await setAuthToken(null);
    setToken(null);
  }, []);

  return { token, loading, isSignedIn: token !== null, signIn, signOut };
}
