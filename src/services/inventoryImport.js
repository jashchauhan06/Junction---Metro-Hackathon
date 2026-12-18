const key = value => String(value ?? '').trim().toUpperCase().replace(/\s+/g, ' ');

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '"') {
      if (quoted && input[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && ch === ',') { row.push(cell); cell = ''; }
    else if (!quoted && (ch === '\n' || ch === '\r')) {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (quoted) throw new Error('An opening CSV quote has no closing quote.');
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(v => String(v ?? '').trim()));
}

export function validateRows(rows) {
  if (!rows.length) throw new Error('The file is empty.');
  const headers = rows[0].map(v => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, ''));
  const column = (...names) => headers.findIndex(h => names.includes(h));
  const cols = { sku: column('sku', 'code', 'partcode', 'partnumber'), qty: column('qty', 'quantity', 'stock'),
    name: column('name', 'partname', 'description'), category: column('category'), condition: column('condition'),
    reserveMin: column('reservemin', 'minimum', 'minstock'), privateMatch: column('privatematch', 'private') };
  if (cols.sku < 0 || cols.qty < 0) throw new Error('Include a SKU and Qty column in the first row.');
  const seen = new Set();
  return rows.slice(1).filter(r => r.some(v => String(v ?? '').trim())).map((r, index) => {
    const read = field => cols[field] < 0 ? '' : String(r[cols[field]] ?? '').trim();
    const sku = read('sku'), qtyText = read('qty'), qty = Number(qtyText);
    if (!sku || !qtyText || !Number.isSafeInteger(qty) || qty < 0) throw new Error(`Row ${index + 2}: enter a SKU and a nonnegative whole quantity.`);
    if (seen.has(key(sku))) throw new Error(`Row ${index + 2}: duplicate SKU ${sku}.`);
    seen.add(key(sku));
    const minText = read('reserveMin'), reserveMin = minText ? Number(minText) : undefined;
    if (minText && (!Number.isSafeInteger(reserveMin) || reserveMin < 0)) throw new Error(`Row ${index + 2}: invalid reserve minimum.`);
    const privacy = read('privateMatch').toLowerCase();
    if (privacy && !['true', 'false', 'yes', 'no', '1', '0'].includes(privacy)) throw new Error(`Row ${index + 2}: private must be yes/no or true/false.`);
    return { sku, qty, name: read('name') || undefined, category: read('category') || undefined,
      condition: read('condition') || undefined, reserveMin,
      privateMatch: privacy ? ['true', 'yes', '1'].includes(privacy) : undefined };
  });
}

export async function readInventoryFile(file) {
  if (/\.csv$/i.test(file.name)) return validateRows(parseCsv(await file.text()));
  if (/\.xlsx$/i.test(file.name)) {
    const { default: readXlsxFile } = await import('read-excel-file/browser');
    const sheets = await readXlsxFile(file);
    return validateRows(sheets[0].data);
  }
  throw new Error('Choose a CSV or XLSX file. Save older XLS files as XLSX first.');
}

export function registerTextToRows(text) {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Enter at least one SKU and quantity.');
  if (/^(sku|code|part\s*(code|number))\s*[,\t]/i.test(lines[0])) return validateRows(parseCsv(lines.join('\n').replace(/\t/g, ',')));
  const rows = lines.map((line, i) => {
    const match = line.match(/^(.+?)(?:\s*[,;\t]\s*|\s+)(\d+)\s*$/);
    if (!match) throw new Error(`Line ${i + 1}: use SKU, quantity.`);
    return [match[1], match[2]];
  });
  return validateRows([['SKU', 'Qty'], ...rows]);
}

// Imported quantities replace existing counts. Missing optional fields preserve existing values.
export function mergeInventory(inventory, rows, source, now = Date.now()) {
  const result = inventory.map(item => ({ ...item }));
  for (const row of rows) {
    const index = result.findIndex(item => key(item.sku) === key(row.sku));
    const fields = Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined));
    const base = index >= 0 ? result[index] : { id: `inv-${now}-${result.length}`, name: row.sku, category: 'Other', condition: 'New', reserveMin: 4, privateMatch: false };
    const updated = { ...base, ...fields, freshness: source, updatedAt: now };
    if (index >= 0) result[index] = updated;
    else result.push(updated);
  }
  return result;
}

// Workspace discovery is limited to this browser's stored inventories.
export function getPublicWorkspaceStock(workspaces, currentId, storage, defaultInventory = []) {
  return workspaces.filter(ws => ws.id !== currentId).flatMap(ws => {
    const storageKey = ws.id === 'ws-1' ? 'sparegrid_inventory_v1' : `sparegrid_inventory_v1_${ws.id}`;
    let items;
    try { const raw = storage.getItem(storageKey); items = raw ? JSON.parse(raw) : ws.id === 'ws-1' ? defaultInventory : []; }
    catch { return []; }
    if (!Array.isArray(items)) return [];
    return items.filter(item => item.privateMatch === false && item.qty > 0).map(item => ({
      sku: item.sku, name: item.name, category: item.category, qty: item.qty,
      workspace: ws.company, area: ws.industrialArea, workspaceId: ws.id,
    }));
  });
}
