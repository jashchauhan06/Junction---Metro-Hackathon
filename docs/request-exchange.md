# Request exchange

Run `npm run dev` for development. For a built preview, run `npm run build` followed by `npm run preview -- --host 0.0.0.0`. Both servers include the request API. A static-only host cannot serve `/api/exchange`.

Requests, quotes and published public stock are stored in `.data/request-exchange.json`. Set `EXCHANGE_DATA_DIR` to a persistent directory to change the location. Run one server instance against this directory.

To try the workflow, create or switch to a supplier workspace, add the matching SKU to inventory, and leave it as Public Match. Visit the buyer workspace and raise a request. The supplier can open Incoming SOS, enter a unit price and ETA, and send a quote. The buyer can accept it from Outgoing. Both workspaces then receive an order. Requests refresh every five seconds while the app is open.

Matching uses exact normalized SKUs, available public stock and the selected radius. Distances are approximate straight-line distances between mapped industrial areas. Unknown areas match only when their area names agree. A workspace must open the app to publish its inventory snapshot.

This is a pilot API. Workspace identity is supplied by the client and is not authenticated. Add server-side authentication, authorization and a transactional database before exposing it to untrusted users or running multiple server instances.
