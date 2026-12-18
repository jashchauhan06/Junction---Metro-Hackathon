import { useCallback, useEffect, useState } from 'react';

async function send(body) {
  const response = await fetch('/api/exchange', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Exchange unavailable.');
  return data;
}

export function useRequestExchange(user, inventory) {
  const [requests, setRequests] = useState([]);
  const [network, setNetwork] = useState({ hub: null, suppliers: [] });
  const [connectionError, setConnectionError] = useState('');
  const [ready, setReady] = useState(false);
  const id = user?.workspaceId;
  const name = user?.company;
  const area = user?.industrialArea;
  const action = useCallback(async (type, fields = {}) => {
    const result = await send({ ...fields, action: type, workspaceId: id });
    setRequests(result.requests); setNetwork(result.dashboard || { hub: null, suppliers: [] }); setConnectionError('');
    return result.requests;
  }, [id]);

  useEffect(() => {
    if (!id || !name || !area) return;
    let active = true, running = false;
    const publish = async () => {
      if (running) return;
      running = true;
      try {
        const result = await send({ action: 'publish', workspaceId: id, name, area,
          stock: inventory.filter(item => !item.privateMatch).map(({ sku, qty }) => ({ sku, qty })) });
        if (active) { setRequests(result.requests); setNetwork(result.dashboard || { hub: null, suppliers: [] }); setReady(true); setConnectionError(''); }
      } catch (error) { if (active) { setConnectionError(error.message || 'Request exchange is unavailable. Check the app server and try again.'); setReady(false); } }
      finally { running = false; }
    };
    const refresh = async () => {
      if (running) return;
      running = true;
      try {
        const response = await fetch(`/api/exchange?workspaceId=${encodeURIComponent(id)}`, { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw Error(data.error || 'Request exchange is unavailable.');
        if (active) { setRequests(data.requests); setNetwork(data.dashboard || { hub: null, suppliers: [] }); setConnectionError(''); }
      } catch (error) { if (active) setConnectionError(error.message || 'Request exchange is unavailable. Retrying automatically.'); }
      finally { running = false; }
    };
    publish();
    const timer = setInterval(refresh, 5000), retry = setInterval(publish, 30000);
    window.addEventListener('focus', refresh);
    return () => { active = false; clearInterval(timer); clearInterval(retry); window.removeEventListener('focus', refresh); };
  }, [id, name, area, inventory]);
  return { requests, network, action, connectionError, ready };
}
