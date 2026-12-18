# SpareGrid acceptance checklist and gap report

**Can a factory source a newly listed spare from another business?** The current build stops at discovery and SOS delivery. In two isolated browser profiles in Hingna MIDC, QA Spares listed a public part. QA Factory found zero matches and its new request never appeared in the supplier inbox during the check. Code inspection confirmed that the two pages use separate local datasets and no request transport. Real time to a confirmed offer or handover cannot yet be measured.

[Open the latest browser results](latest.md) for individual observations. The initial audit recorded 21 passes, 26 gaps, one blocked end-to-end scenario and no test runner errors. These are individual checks of unequal importance. One failed delivery check blocks the pilot regardless of how many screens work.

## Rerun the browser checks

From the project root in PowerShell, run the following command. The test dependencies are already installed on this computer.

```powershell
npm --prefix qa test
```

On a fresh checkout, run `npm ci` and `npm --prefix qa ci` first. Use a Node version supported by the project and Playwright and have Chromium, Chrome or Edge installed. If the browser is missing, run `node qa/node_modules/playwright-core/cli.js install chromium`.

The command rebuilds the app, runs a local Vite preview, launches fresh headless browser profiles, replaces [latest.md](latest.md) and closes the preview. Exit code 1 after a completed report signals a gap or blocked check. Exit code 2 signals a test section error. A build or startup failure can stop the run before a new report is written. Check the timestamp.

The checks target the current demo data and labels. They use fake credentials and block external browser requests. They do not validate live map tiles, road routing, email, Google sign-in, real businesses, physical delivery or mobile layouts. Once login or a remote backend is implemented, switch the runner to isolated test accounts and allow the test API. Keep demo records separate from real pilot data.

## Reproduce the decisive test by hand

Run `npm run dev` in the project root. Open the printed local URL in a normal window and an InPrivate or incognito window. Two ordinary tabs can share the same sign-in. Use test data only. Start with a clean browser profile if a previous demo account is still signed in.

| Step | Action | Pass condition |
|---|---|---|
| 1 | In the normal window, enter `buyer@example.test` and `sample123`. Use the bottom-left workspace switcher to add **QA Factory** in Hingna MIDC. In the private window create **QA Spares** using a different test email, choose Hingna MIDC and skip verification. | The two windows identify different companies. Demo login accepts invented credentials. |
| 2 | Supplier opens Inventory → Add part. Enter `QA-7319-ZZ`, Test bearing, quantity 3, minimum 4. Save, then press + once. | The row shows 4 and Public Match. Use a new code on future runs if data persists. |
| 3 | Buyer opens Find parts and searches that exact code. | QA Spares appears with current availability, location and a way to request confirmation. **This failed.** |
| 4 | Buyer clicks Raise SOS for the same code, quantity 2, need within 30 minutes, radius 5 km. Start a timer. Supplier opens Requests → Incoming SOS. | The same new request appears for the nearby supplier without retyping it. **This failed.** Five seconds is a local test threshold chosen for this audit. The brief does not specify a delivery SLA. |
| 5 | Supplier checks the physical part, confirms the exact code, quantity, condition, ₹500 per unit and 20-minute ETA. | Buyer sees a timestamped offer from QA Spares tied to the same request. Stop the first-response timer. |
| 6 | Buyer reserves once, clicks again and reloads both windows. | Both sides see the same order ID, two units and ₹1,000 total. Only one offer wins. Two of four units remain available. |
| 7 | Supplier dispatches. Buyer inspects the part and shares a handover code. Supplier tries a wrong code, then the right one. | Only the right code completes the order. The verifier cannot read the answer from the error. Two units remain on hand, no hold remains and a retry cannot deduct twice. Record elapsed time from SOS to handover. |
| 8 | Reload, switch workspaces and sign back in. | The request, order and stock persist for their owners. Another business cannot edit or see private records. |

Steps 5–7 were blocked on the **new request**. The browser checks also exercise existing sample requests and orders independently. A successful sample handover does not establish that a new buyer and seller can transact.

## What to fix first

| Priority | Evidence from this build | Minimum change to test next |
|---|---|---|
| 1. Shared records and identity | A wrong password opens the dashboard. Switching workspace shows the same inventory. Refresh removes the new stock, SOS and purchases. | Store user and business membership, inventory and requests in a shared service. Authorize each operation for its business. Verify reload and isolation with two accounts. |
| 2. Discovery and urgency | Public stock is missing from search. The SOS stays with the buyer. A sample 5 km request includes an offer 6.8 km away. Adjusting inventory to 7 leaves the quote screen showing 8. | Match current stock by normalized part code, available quantity and distance. Deliver the same request ID to eligible businesses. Allow nearby paper-only shops to answer manually. Show confirmation time and ETA. |
| 3. Reservation and handover | Requests marks all three offers Reserved. Dashboard, Requests and Messages create no purchase. Find parts creates duplicate orders on repeated clicks. A two-unit sale leaves 8 units unchanged. | Use one reservation operation across all entry points. Hold available stock once, create one shared order, release expired holds, and finalize once on verified handover. |
| 4. Imperfect data and trust | One CSV row reports four imports and adds zero. Scan claims success without input. A Fenner belt photo returns an SKF bearing. Searching `6205 2rs` misses `SKF 6205-2RS`. | Prioritize manual entry and real CSV parsing with row-level errors. Normalize case, spaces and punctuation while preserving model suffixes. Require specification confirmation for substitutes. Label or hide simulated identification and scanning. |
| 5. Reporting and polish | The dashboard stays at 3 active requests after a new SOS. Header search discards the query. Auto-expand resets after saving. Rapid navigation triggered Leaflet’s `_leaflet_pos` error during zoom completion. | Derive metrics from events, forward the query, save preferences and test leaving Industrial map during a zoom. Investigate map teardown in `LiveClusterMap.jsx`. |

### Where the behavior comes from

- [App.jsx](../src/App.jsx) initializes requests, inventory, orders and messages in React state. Each reservation entry point has its own handler.
- [AuthContext.jsx](../src/context/AuthContext.jsx) saves local profiles and workspaces. [Login.jsx](../src/components/auth/Login.jsx) checks input length and passes no password to sign-in.
- [FindPartsPage.jsx](../src/pages/FindPartsPage.jsx) searches [sample data](../src/data/pagesData.js). [InventoryPage.jsx](../src/pages/InventoryPage.jsx) reports fixed import counts.
- [RequestsPage.jsx](../src/pages/RequestsPage.jsx) uses request-wide reservation status. [OrdersPage.jsx](../src/pages/OrdersPage.jsx) checks the demo code in the browser. [StatsRow.jsx](../src/components/StatsRow.jsx) reads [fixed metrics](../src/data/dashboardData.js).

## Before a Hingna MIDC pilot

These are proposed acceptance tests for a connected version. They have not passed on the current build.

- [ ] Import [one.csv](one.csv). Verify exactly one belt and quantity 7. Repeat with a missing quantity, a duplicate row and a nonnumeric quantity. Show the rejected rows and prevent silent stock inflation.
- [ ] Have a repair shop with no online stock answer an SOS after checking its paper register. Keep unconfirmed stock distinct from confirmed offers.
- [ ] Place one supplier at 4 km and one at 8 km. Only the first receives a 5 km request. Expand to 10 km and verify the second receives it once. Test no stock, stale stock, expired offers and no replies.
- [ ] Have two buyers try to reserve the last unit simultaneously. Only one succeeds. Cancel or expire the hold and verify the unit becomes available again.
- [ ] Compare two confirmed offers where the nearer supplier is slower. Show which ETA meets the deadline. Check the exact part and specifications before accepting alternatives.

Start with a suggested group of three factories, one dealer and one repair shop in Hingna MIDC. Run timed drills with a bearing, a sensor and a paper-only listing. Log SOS creation, first confirmed offer, reservation and handover. Track unanswered requests alongside median response time and the fraction delivered before deadline. Compare with the same participants’ usual phone sourcing times before claiming a reduction in downtime. Repeat in a second cluster such as MIHAN once the same transaction works across independent businesses.
