import { useEffect, useRef, useState } from 'react';
import { registerTextToRows, validateRows } from '../services/inventoryImport';
import Icon from './Icon';

export default function InventoryImportDialog({ initialRows, source = 'Register scan', onClose, onConfirm }) {
  const [rows, setRows] = useState(initialRows || null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [camera, setCamera] = useState(false);
  const [origin, setOrigin] = useState(source);
  const video = useRef(null), controls = useRef(null), worker = useRef(null), mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; controls.current?.stop(); worker.current?.terminate(); };
  }, []);

  async function scanFile(event, mode) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(''); setBusy(mode === 'ocr' ? 'Reading register…' : 'Reading barcode…');
    let url;
    try {
      if (mode === 'ocr') {
        const { createWorker } = await import('tesseract.js');
        const base = new URL(import.meta.env.BASE_URL, window.location.origin).href + 'ocr';
        const w = await createWorker('eng', 1, { workerPath: `${base}/worker.min.js`, corePath: `${base}/core.wasm.js`, langPath: base, workerBlobURL: false });
        worker.current = w;
        if (!mounted.current) return;
        const result = await w.recognize(file);
        if (mounted.current) { setText(result.data.text); setOrigin('Register scan'); }
      } else {
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        url = URL.createObjectURL(file);
        const result = await new BrowserMultiFormatReader().decodeFromImageUrl(url);
        if (mounted.current) { setText(`${result.getText()}, 1`); setOrigin('Barcode scan'); }
      }
    } catch (e) { if (mounted.current) setError(mode === 'ocr' ? `Could not read register: ${e.message}` : 'No readable barcode found. Try a clearer image.'); }
    finally { if (url) URL.revokeObjectURL(url); if (worker.current) { await worker.current.terminate(); worker.current = null; } if (mounted.current) setBusy(''); }
  }

  useEffect(() => {
    if (!camera || !video.current) return;
    let active = true;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        const c = await new BrowserMultiFormatReader().decodeFromVideoDevice(undefined, video.current, (result, _, scanControls) => {
          if (result && active) { scanControls.stop(); setText(`${result.getText()}, 1`); setOrigin('Barcode scan'); setCamera(false); }
        });
        if (!active) c.stop(); else controls.current = c;
      } catch { if (active) { setError('Camera unavailable. Check browser permissions or upload a barcode image.'); setCamera(false); } }
    })();
    return () => { active = false; controls.current?.stop(); controls.current = null; };
  }, [camera]);

  function preview() {
    try { const parsed = registerTextToRows(text); if (!parsed.length) throw Error('No rows found.'); setRows(parsed); setError(''); }
    catch (e) { setError(e.message); }
  }
  const fileClass = 'cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold';
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label="Import inventory" className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{rows ? 'Review inventory import' : 'Scan register or barcode'}</h2>
        <button aria-label="Close import" onClick={onClose}><Icon name="x" className="h-5 w-5" /></button></div>
      {rows ? <>
        <p className="text-sm text-gray-600">{rows.length} rows. Existing SKUs will have their quantities replaced. Review before saving.</p>
        <div className="max-h-64 overflow-auto"><table className="w-full text-left text-sm"><thead><tr><th>SKU</th><th>Quantity</th><th>Category</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-gray-100"><td className="py-2">{r.sku}</td><td><input aria-label={`Quantity for ${r.sku}`} type="number" min="0" step="1" value={r.qty} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, qty: e.target.value === '' ? '' : Number(e.target.value) } : x))} className="w-20 rounded border border-gray-300 px-2 py-1" /></td><td>{r.category || 'Keep / default'}</td></tr>)}</tbody></table></div>
        <button className="rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white" onClick={() => {
          if (rows.some(r => !Number.isSafeInteger(r.qty) || r.qty < 0)) { setError('Enter valid nonnegative whole quantities.'); return; }
          onConfirm(rows, origin);
        }}>Save {rows.length} rows</button>
      </> : <>
        <div className="flex flex-wrap gap-2">
          <label className={fileClass}>Register photo<input type="file" accept="image/*" disabled={!!busy} onChange={e => scanFile(e, 'ocr')} className="hidden" /></label>
          <label className={fileClass}>Barcode image<input type="file" accept="image/*" disabled={!!busy} onChange={e => scanFile(e, 'barcode')} className="hidden" /></label>
          <button className={fileClass} disabled={!!busy} onClick={() => setCamera(v => !v)}>{camera ? 'Stop camera' : 'Use camera'}</button>
        </div>
        {camera && <video ref={video} autoPlay muted playsInline className="max-h-56 w-full rounded-lg bg-black" />}
        <p className="text-sm text-gray-600">Review the extracted text. Enter one SKU and quantity per line, such as SKF 6205-2RS, 4.</p>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={6} className="w-full rounded-lg border border-gray-300 p-3 text-sm" placeholder="SKU, quantity" />
        {busy && <p role="status" className="text-sm text-gray-600">{busy}</p>}
        <button disabled={!!busy || camera} className="rounded-lg bg-brand-500 px-4 py-2 font-semibold text-white disabled:opacity-50" onClick={preview}>Review rows</button>
      </>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </section>
  </div>;
}
