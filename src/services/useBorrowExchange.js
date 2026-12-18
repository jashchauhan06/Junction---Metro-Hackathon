import { useCallback, useEffect, useState } from 'react';

export function useBorrowExchange(user) {
  const id = user?.workspaceId;
  const [data, setData] = useState({ listings: [], agreements: [] });
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!id) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/borrow?workspaceId=${encodeURIComponent(id)}`, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw Error(result.error || 'Borrow exchange is unavailable.');
        if (active) { setData(result); setReady(true); setError(''); }
      } catch (error) { if (active) setError(error.message || 'Borrow exchange is unavailable. Retrying automatically.'); }
    };
    setReady(false);
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [id]);
  const action = useCallback(async (type, fields = {}) => {
    const response = await fetch('/api/borrow', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, action: type, workspaceId: id, workspaceName: user?.company }) });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || 'Borrow exchange failed.');
    setData(result); setError(''); setReady(true);
  }, [id, user?.company]);
  return { ...data, error, ready, action };
}
