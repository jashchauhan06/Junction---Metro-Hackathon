# SpareGrid browser check

2026-12-18T13:41:46.482Z · Chromium 156.0.8078.4 · local production build

**21 PASS · 26 GAP · 1 BLOCKED · 0 ERROR**

PASS covers only the action named. GAP means observed behavior missed the expectation. BLOCKED means a prerequisite was absent. ERROR means the test itself could not finish. External services were blocked.

| Result | Expected behavior | Observation |
|---|---|---|
| PASS | Signed-out visitors reach login | Both clean browser profiles reached /login. |
| GAP | Reject unregistered credentials | An invented buyer account entered the dashboard. |
| PASS | Buyer has a separate Hingna workspace | QA Factory, Hingna MIDC |
| PASS | Registration opens the named workspace | QA Spares, Hingna MIDC |
| PASS | All ten workspace sections open | Dashboard, Find parts, Industrial map, Requests, Inventory, Orders, Borrow & exchange, Messages, Analytics, Settings |
| PASS | Manual entry and reserve alert | QA-7319-ZZ Test bearing Bearings New 3 Low (min 4) Added just now Public Match |
| PASS | Increase stock by one | Quantity after + is 4 |
| GAP | One CSV row becomes one stock item | Imported 4 spare-part rows from "one.csv". Matching inventory rows = 0 |
| GAP | Register scan requires input before claiming success | No document supplied. Rows 7 → 7. Scanned paper stock register — 4 parts synced & freshness updated |
| GAP | Header passes the query to Find parts | Find parts received "" |
| PASS | Search for SKF 6205-2RS | SKF 6205-2RS |
| GAP | Search for 6205 2rs | No match |
| PASS | Search for NTN 6205LLU | SKF 6205-2RS |
| PASS | Sort sample offers by eta | First supplier is Apex Bearings |
| PASS | Sort sample offers by price | First supplier is Shakti Tools |
| PASS | Sort sample offers by distance | First supplier is Shakti Tools |
| GAP | Buyer finds the other business’s public stock | QA-7319-ZZ results = 0, supplier visible = false |
| GAP | Photo of a belt does not identify a bearing | Fenner belt photo returned SKF 6205-2RS |
| PASS | New SOS shows quantity, deadline and radius locally | Qty 2 • Need within 30 min • Radius 5 km |
| GAP | Second business sees this SOS within 5 seconds | Matching incoming requests = 0 in QA Spares. |
| BLOCKED | Quote, reserve and hand over the same new request | No incoming request to quote. Later tests use sample records. |
| PASS | Expand the displayed radius | 5 km → 10 km |
| GAP | Dashboard counts the new request | Active requests 3 → 3 |
| GAP | Quote screen uses adjusted sensor inventory | Inventory = 7. Need within 30 min • Your stock: 8 units |
| PASS | Local quote on sample incoming SOS | Offer sent (₹1,321) |
| GAP | Offers respect the stated radius | REQ-904 shows Radius 5 km and distances 4.2 km, 6.8 km, 2.1 km |
| GAP | Only the selected supplier is marked reserved | 3 supplier rows marked Reserved for one click. |
| GAP | Request reservation adds one purchase | Purchases 3 → 3 |
| GAP | Dashboard reservation adds a purchase | Purchases 3 → 3 |
| PASS | Message appears locally | Checked the sender’s thread only. |
| GAP | Chat reservation adds a purchase | Purchases 3 → 3 |
| PASS | Catalog reservation adds a matching purchase | Purchases 3 → 4. Newest SKU is OMRON E2E-X5ME1 |
| GAP | One reserved sensor reduces available catalog stock | 11 pcs → 11 pcs |
| GAP | Clicking Reserved again prevents duplicate purchases | Two clicks on the same offer added 2 purchases. |
| PASS | Wrong code is rejected | Order stayed open after an incorrect code. |
| GAP | Verifier is not given the buyer’s handover code | Seller saw Invalid OTP (demo: 6152) |
| PASS | Correct demo code completes the sale locally | Checked ORD-S-112, two sensors. |
| GAP | Completed two-unit sale decrements stock once | Sensor quantity 8 → 8 |
| PASS | Hingna repair shop filter | Shakti Tools Repair Shop • 2.1 km 15 min |
| PASS | Borrow return changes local status | Returned agreements 1 → 2 |
| GAP | Saved auto-expand preference survives navigation | Saved off, reopened on |
| GAP | Separate workspace has its own inventory | Rows for QA Spares’ SKU in Central Spares Depot = 1 |
| GAP | Supplier stock survives reload | New inventory rows after refresh = 0 |
| GAP | New SOS survives reload | Matching outgoing requests after refresh = 0 |
| GAP | New purchases survive reload | Purchases 6 → 3 |
| PASS | Sign out restores login redirect | Reopening / returned to /login. |
| GAP | Registered supplier’s wrong password is refused | Dashboard opened with a different password. |
| GAP | No uncaught page errors | Cannot read properties of undefined (reading '_leaflet_pos'), Cannot read properties of undefined (reading '_leaflet_pos') |
