import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const results = [];
const errors = [];
const sku = 'QA-7319-ZZ';
const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const click = (scope, name) => button(scope, name).click();
const has = (scope, text) => scope.getByText(text, { exact: true }).first().isVisible();
const row = (p, text) => p.locator('tbody tr').filter({ hasText: text });
const search = p => p.getByPlaceholder('Search by part name');
const orders = p => p.getByText(/^ORD-/).count();
const requestCard = (p, code) => p.getByText(code, { exact: true }).locator('../../..');
const stat = (p, label) => p.getByText(label, {exact:true}).locator('..').locator('span').first().innerText();

function record(check, ok, observation) {
  const status = ok ? 'PASS' : 'GAP';
  results.push([status, check, observation]);
  console.log(status, check, '-', observation);
}

async function section(name, run) {
  try { await run(); }
  catch (e) {
    results.push(['ERROR', name, e.message.split('\n')[0]]);
    console.error(name, e.message);
  }
}

async function nav(page, name) {
  await click(page.locator('aside'), name === 'Requests' ? /^Requests/ : name);
  await page.locator('main h1').filter({hasText:name}).waitFor();
}

async function openBrowser() {
  for (const channel of [undefined, 'chrome', 'msedge']) {
    try { return await chromium.launch({channel, headless:true}); }
    catch (e) { if (channel === 'msedge') throw e; }
  }
}

const server = await preview({root, preview:{host:'127.0.0.1', port:4187, open:false}});
const origin = new URL(server.resolvedUrls.local[0]).origin;
let browser;
async function start() {
  const p = await browser.newPage({viewport:{width:1600,height:1000}});
  p.setDefaultTimeout(5000);
  p.on('pageerror', e => {
    errors.push(e.message);
    console.warn(e.stack?.split('\n').slice(0,6).join('\n') || e.message);
  });
  // Keep the test local. Map tiles, routing providers and avatar services are out of scope.
  await p.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  await p.goto(origin);
  await p.waitForURL('**/login');
  return p;
}

async function signIn(p, email, password) {
  await p.getByPlaceholder('jash@vidarbhatools.in').fill(email);
  await p.locator('.sign-in-box input[type=password]').fill(password);
  await click(p, 'Enter Dashboard');
}

async function run() {
  const [buyer, seller] = await Promise.all([start(), start()]);
  record('Signed-out visitors reach login', true, 'Both clean browser profiles reached /login.');
  await Promise.all([
    (async () => {
      await signIn(buyer, 'buyer@example.test', 'sample123');
      const entered = await buyer.locator('main h1').waitFor().then(()=>true,()=>false);
      record('Reject unregistered credentials', !entered && await button(buyer,'Enter Dashboard').isVisible(),
        entered ? 'An invented buyer account entered the dashboard.' : 'Dashboard did not open.');
      if (!entered) throw new Error('Configure a real buyer test account for this build.');
      const side = buyer.locator('aside');
      await click(side,/Vidarbha Tools/);
      await click(side,'Add Workspace Unit');
      await side.getByPlaceholder('Unit / Company name').fill('QA Factory');
      await click(side,'Create');
      await button(side,/QA Factory/).waitFor();
      record('Buyer has a separate Hingna workspace',await button(side,/QA Factory.*Hingna MIDC/).isVisible(),
        (await side.locator('button').last().innerText()).replaceAll('\n',', '));
    })(),
    (async () => {
      await click(seller, 'Create Business Account');
      for (const [label, value] of [
        ['Jash Chauhan','Test Supplier'], ['+91 98230 00000','9000000000'],
        ['ops@company.in','supplier@example.test'], ['Min 6 chars','sample456'],
        ['Vidarbha Tools','QA Spares'], ['Plant Head','Storekeeper']
      ]) await seller.getByPlaceholder(label, {exact:true}).fill(value);
      await click(seller, 'Continue to Verification');
      await click(seller, /Skip verification/);
      await seller.locator('main h1').waitFor();
      record('Registration opens the named workspace', await has(seller.locator('aside'),'QA Spares'),
        (await seller.locator('aside button').last().innerText()).replaceAll('\n',', '));
    })()
  ]);

  const initialCount = await stat(buyer,'Active requests');
  await section('Sidebar navigation', async () => {
    const pages = ['Dashboard','Find parts','Industrial map','Requests','Inventory','Orders',
      'Borrow & exchange','Messages','Analytics','Settings'];
    for (const name of pages) await nav(buyer,name);
    record('All ten workspace sections open', true, pages.join(', '));
  });

  await section('Manual inventory', async () => {
    await nav(seller,'Inventory');
    await click(seller,'Add part');
    await seller.getByPlaceholder('e.g. SKF 6305-2RS').fill(sku);
    await seller.getByPlaceholder('Deep Groove Ball Bearing').fill('Test bearing');
    await seller.getByRole('spinbutton').first().fill('3');
    await click(seller,'Save to Stock');
    const item = row(seller,sku);
    await item.waitFor();
    record('Manual entry and reserve alert', await has(item,'3') && await has(item,'Low (min 4)') && await has(item,'Public Match'),
      (await item.innerText()).replace(/\s+/g,' '));
    await item.getByRole('button').nth(1).click();
    record('Increase stock by one',await has(item,'4'), 'Quantity after + is ' + await item.locator('td').nth(3).locator('span').first().innerText());
  });

  await section('Inventory import', async () => {
    await nav(seller,'Inventory');
    await seller.locator('input[type=file]').setInputFiles({
      name:'one.csv', mimeType:'text/csv', buffer:Buffer.from('sku,name,category,qty\nQA-CSV-01,Test belt,Belts,7\n')
    });
    const banner = await seller.getByText(/Imported .*rows/).innerText();
    const n = await row(seller,'QA-CSV-01').count();
    record('One CSV row becomes one stock item', n===1 && await has(row(seller,'QA-CSV-01'),'7'), banner + '. Matching inventory rows = ' + n);
    const count = await seller.locator('tbody tr').count();
    await click(seller,'Scan Register / Barcode');
    const after = await seller.locator('tbody tr').count();
    record('Register scan requires input before claiming success', !(await has(seller,'Scanned paper stock register — 4 parts synced & freshness updated')),
      'No document supplied. Rows ' + count + ' → ' + after + '. ' + await seller.getByText(/Scanned paper/).innerText());
  });

  await section('Discovery',async () => {
    await nav(buyer,'Dashboard');
    const global = buyer.getByPlaceholder('Search anything');
    await global.fill('6205');
    await global.press('Enter');
    await search(buyer).waitFor();
    record('Header passes the query to Find parts', await search(buyer).inputValue()==='6205',
      'Find parts received ' + JSON.stringify(await search(buyer).inputValue()));
    for (const query of ['SKF 6205-2RS','6205 2rs','NTN 6205LLU']) {
      await search(buyer).fill(query);
      const matches = await buyer.locator('main h3').allTextContents();
      record('Search for ' + query, matches.length===1 && matches[0]==='SKF 6205-2RS',matches.join(', ') || 'No match');
    }
    await search(buyer).fill('6205');
    for (const [sort, first] of [['eta','Apex Bearings'],['price','Shakti Tools'],['distance','Shakti Tools']]) {
      await buyer.getByRole('combobox').selectOption(sort);
      const top = await buyer.locator('tbody tr').first().locator('td').first().innerText();
      record('Sort sample offers by ' + sort, top===first, 'First supplier is ' + top);
    }
    await search(buyer).fill(sku);
    const hit = buyer.getByRole('heading',{name:sku,exact:true});
    await hit.waitFor({timeout:2000}).catch(()=>{});
    record('Buyer finds the other business’s public stock', await hit.isVisible() && await has(buyer,'QA Spares'),
      sku + ' results = ' + await hit.count() + ', supplier visible = ' + await has(buyer,'QA Spares'));
    await buyer.locator('input[type=file]').setInputFiles(root + '/public/images/parts/fenner-spb-1800.jpg');
    const guess = await search(buyer).inputValue();
    record('Photo of a belt does not identify a bearing', !guess.includes('6205'), 'Fenner belt photo returned ' + guess);
  });

  await section('Emergency request',async () => {
    await nav(seller,'Requests');
    await click(seller,/Incoming SOS/);
    await click(buyer,'Raise SOS');
    await buyer.getByPlaceholder('e.g. OMRON E2E-X5ME1').fill(sku);
    await buyer.getByRole('spinbutton').fill('2');
    await click(buyer,'Broadcast SOS');
    const card = requestCard(buyer,sku);
    await card.waitFor();
    const details = await card.innerText();
    record('New SOS shows quantity, deadline and radius locally',details.includes('Qty 2') && details.includes('30 min') && details.includes('Radius 5 km'),details.split('\n').find(s=>s.includes('Qty')) ?? 'Missing quantity');
    const incoming = seller.getByRole('heading',{name:sku,exact:true});
    await incoming.waitFor({timeout:5000}).catch(()=>{});
    const delivered = await incoming.isVisible();
    record('Second business sees this SOS within 5 seconds',delivered,
      'Matching incoming requests = ' + await incoming.count() + ' in QA Spares.');
    if (!delivered) results.push(['BLOCKED','Quote, reserve and hand over the same new request','No incoming request to quote. Later tests use sample records.']);
    await click(card,'Expand +5 km');
    const expanded = (await card.innerText()).includes('Radius 10 km');
    record('Expand the displayed radius',expanded, expanded ? '5 km → 10 km' : '10 km missing');
    await nav(buyer,'Dashboard');
    const now = await stat(buyer,'Active requests');
    record('Dashboard counts the new request',Number(now)===Number(initialCount)+1,'Active requests ' + initialCount + ' → ' + now);
    await nav(seller,'Inventory');
    const omron = row(seller,'OMRON');
    await omron.getByRole('button').first().click();
    const actual = await omron.locator('td').nth(3).locator('span').first().innerText();
    await nav(seller,'Requests');
    await click(seller,/Incoming SOS/);
    const shown = await seller.getByText(/Your stock/).first().innerText();
    record('Quote screen uses adjusted sensor inventory',shown.includes(actual+' units'),'Inventory = '+actual+'. '+shown);
    const price = seller.getByPlaceholder('Price (e.g. ₹1,400)').first();
    await price.fill('₹1,321');
    await click(seller,'Confirm & Quote');
    record('Local quote on sample incoming SOS',await has(seller,'Offer sent (₹1,321)'),await seller.getByText(/Offer sent/).first().innerText());
    await nav(seller,'Inventory');
    await omron.getByRole('button').nth(1).click();
  });

  await section('Request reservation',async () => {
    await nav(buyer,'Orders');
    const before = await orders(buyer);
    await nav(buyer,'Requests');
    const req = requestCard(buyer,'REQ-904');
    record('Offers respect the stated radius',!(await req.innerText()).includes('6.8 km'),
      'REQ-904 shows ' + (await req.innerText()).match(/Radius \d+ km/)?.[0] + ' and distances ' + (await req.innerText()).match(/\d+\.\d+ km/g)?.join(', '));
    await click(row(req,'Apex Bearings'),'Reserve Part');
    const selected = await button(req,'Reserved').count();
    record('Only the selected supplier is marked reserved',selected===1,selected + ' supplier rows marked Reserved for one click.');
    await nav(buyer,'Orders');
    const after = await orders(buyer);
    record('Request reservation adds one purchase',after===before+1,'Purchases ' + before + ' → ' + after);
  });

  await section('Other reservation paths',async () => {
    await nav(buyer,'Orders');
    const before = await orders(buyer);
    await nav(buyer,'Dashboard');
    await click(buyer,'Reserve part');
    await nav(buyer,'Orders');
    const after = await orders(buyer);
    record('Dashboard reservation adds a purchase',after===before+1,'Purchases ' + before + ' → ' + after);
    await nav(buyer,'Messages');
    const message = buyer.getByPlaceholder('Type message');
    await message.fill('QA please confirm today');
    await message.press('Enter');
    record('Message appears locally',await has(buyer,'QA please confirm today'),'Checked the sender’s thread only.');
    await click(buyer,'Reserve Offer');
    await buyer.locator('main h1').filter({hasText:'Orders'}).waitFor();
    const total = await orders(buyer);
    record('Chat reservation adds a purchase',total===after+1,'Purchases ' + after + ' → ' + total);
  });

  await section('Catalog reservation',async () => {
    await nav(buyer,'Orders');
    const before = await orders(buyer);
    await nav(buyer,'Find parts');
    await search(buyer).fill('OMRON');
    const offer = row(buyer,'Nagpur Automation');
    await click(offer,'Reserve');
    await nav(buyer,'Orders');
    const after = await orders(buyer);
    record('Catalog reservation adds a matching purchase',after===before+1 && await has(buyer,'OMRON E2E-X5ME1') && await has(buyer,'Nagpur Automation'),
      'Purchases ' + before + ' → ' + after + '. Newest SKU is ' + await buyer.locator('main h3').first().innerText());
    await nav(buyer,'Find parts');
    await search(buyer).fill('OMRON');
    const available = await offer.locator('td').nth(1).innerText();
    record('One reserved sensor reduces available catalog stock',available==='10 pcs','11 pcs → ' + available);
    await click(offer,/^Reserve/);
    await click(offer,/^Reserve/);
    await nav(buyer,'Orders');
    const duplicateCount = await orders(buyer);
    record('Clicking Reserved again prevents duplicate purchases',duplicateCount===after+1,
      'Two clicks on the same offer added ' + (duplicateCount-after) + ' purchases.');
  });

  await section('Sale and handover',async () => {
    await nav(seller,'Inventory');
    const sensor = row(seller,'OMRON');
    const qty = () => sensor.locator('td').nth(3).locator('span').first().innerText();
    const before = Number(await qty());
    await nav(seller,'Orders');
    await click(seller,/Sales \/ Dispatches/);
    await click(seller,'Mark Dispatched');
    const otp = seller.getByPlaceholder('Enter OTP');
    await otp.fill('0000');
    await click(seller,'Confirm Handover');
    const feedback = await seller.getByText(/Invalid OTP/).innerText();
    record('Wrong code is rejected',await otp.isVisible() && feedback.includes('Invalid OTP'),'Order stayed open after an incorrect code.');
    record('Verifier is not given the buyer’s handover code',!feedback.includes('6152') && !(await has(seller,'6152')),
      'Seller saw ' + feedback);
    await otp.fill('6152');
    await click(seller,'Confirm Handover');
    record('Correct demo code completes the sale locally',await seller.getByText(/Handover confirmed •/).isVisible(),'Checked ORD-S-112, two sensors.');
    await nav(seller,'Inventory');
    const after = Number(await qty());
    record('Completed two-unit sale decrements stock once',after===before-2,'Sensor quantity ' + before + ' → ' + after);
  });

  await section('Map and borrowing', async () => {
    await nav(buyer,'Industrial map');
    await click(buyer,'Hingna MIDC (Pilot)');
    await click(buyer,'Repair Shop');
    const list = buyer.locator('h4').filter({hasText:'Hingna MIDC Partners'}).locator('..');
    const found = await list.getByRole('button').allInnerTexts();
    record('Hingna repair shop filter',found.length===1 && found[0].includes('Shakti Tools'),found.join(', '));
    await nav(buyer,'Borrow & exchange');
    const returned = buyer.getByText('Returned',{exact:true});
    const before = await returned.count();
    await button(buyer,'Confirm Return / Replaced').first().click();
    const after = await returned.count();
    record('Borrow return changes local status',after===before+1,'Returned agreements ' + before + ' → ' + after);
  });

  await section('Preferences', async () => {
    await nav(buyer,'Settings');
    const auto = buyer.getByRole('checkbox',{name:/Auto-Expand/});
    await auto.uncheck();
    await click(buyer,'Save Preferences');
    await nav(buyer,'Dashboard');
    await nav(buyer,'Settings');
    const checked = await auto.isChecked();
    record('Saved auto-expand preference survives navigation',!checked,'Saved off, reopened ' + (checked?'on':'off'));
  });

  await section('Workspace boundaries',async () => {
    await nav(seller,'Inventory');
    await row(seller,sku).waitFor();
    await click(seller.locator('aside'),/QA Spares/);
    await click(seller.locator('aside'),/Central Spares Depot/);
    record('Separate workspace has its own inventory',await row(seller,sku).count()===0,
      'Rows for QA Spares’ SKU in Central Spares Depot = ' + await row(seller,sku).count());
    await click(seller.locator('aside'),/Central Spares Depot/);
    await click(seller.locator('aside'),/QA Spares/);
  });

  await section('Reload and logout',async () => {
    await nav(buyer,'Orders');
    const before = await orders(buyer);
    await Promise.all([buyer.reload(),seller.reload()]);
    await nav(seller,'Inventory');
    const items = await row(seller,sku).count();
    record('Supplier stock survives reload',items===1,'New inventory rows after refresh = ' + items);
    await nav(buyer,'Requests');
    const requests = await buyer.getByRole('heading',{name:sku,exact:true}).count();
    record('New SOS survives reload',requests===1,'Matching outgoing requests after refresh = ' + requests);
    await nav(buyer,'Orders');
    const after = await orders(buyer);
    record('New purchases survive reload',before===after && await has(buyer,'OMRON E2E-X5ME1'),'Purchases ' + before + ' → ' + after);
    await click(seller,'Sign out');
    await seller.waitForURL('**/login');
    await seller.goto(origin);
    await seller.waitForURL('**/login');
    record('Sign out restores login redirect',true,'Reopening / returned to /login.');
    await signIn(seller,'supplier@example.test','wrong-password');
    const accepted = await seller.locator('main h1').waitFor().then(()=>true,()=>false);
    record('Registered supplier’s wrong password is refused',!accepted && await button(seller,'Enter Dashboard').isVisible(),
      accepted?'Dashboard opened with a different password.':'Dashboard did not open.');
  });
}

try {
  browser = await openBrowser();
  console.log('Chromium',browser.version());
  await section('Session setup',run);
  record('No uncaught page errors',errors.length===0,errors.join(', ') || 'None observed');
  const count = status => results.filter(r=>r[0]===status).length;
  const summary = ['PASS','GAP','BLOCKED','ERROR'].map(s=>count(s)+' '+s).join(' · ');
  const report = [
    '# SpareGrid browser check', '',
    new Date().toISOString() + ' · Chromium ' + browser.version() + ' · local production build', '',
    '**' + summary + '**', '',
    'PASS covers only the action named. GAP means observed behavior missed the expectation. BLOCKED means a prerequisite was absent. ERROR means the test itself could not finish. External services were blocked.', '',
    '| Result | Expected behavior | Observation |','|---|---|---|',
    ...results.map(r=>'| '+r.map(s=>s.replaceAll('|','\\|').replace(/\s+/g,' ')).join(' | ')+' |'),''
  ];
  await writeFile(new URL('latest.md',import.meta.url),report.join('\n'));
  console.log(summary,'— qa/latest.md');
  process.exitCode = count('ERROR') ? 2 : count('GAP') || count('BLOCKED') ? 1 : 0;
} finally {
  await browser?.close();
  await server.close();
}

