# Borrow and exchange

The development and preview servers expose `/api/borrow`. Agreements and listings are stored in `.data/borrow-exchange.json`, or in `EXCHANGE_DATA_DIR` if set. Run one server against the data directory. Static-only hosting does not provide the API.

Choose **List an Item** in one workspace. In another workspace, request the item from **Available to Borrow**. The owner approves or declines the request in **Agreements**. The borrower requests a return and the owner confirms it. The page refreshes every five seconds.

The original pilot listings and agreements remain available. Pilot listings simulate immediate approval and return. **New Agreement** records an agreement arranged outside the exchange.

Workspace IDs are client supplied. Add server-side authentication and authorization before exposing the API to untrusted users.
