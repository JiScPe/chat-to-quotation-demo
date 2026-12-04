# n8n quotation intake bridge (Phase 2)

This optional local workflow sends a synthetic webhook request to the existing
Next.js `POST /api/intake` and returns the API's JSON body and status. n8n only
forwards `catalog` and `message`; SKU matching, validation and pricing are
handled by Next.js. No real LINE or Google Sheets connection, credentials or
deployment are needed. The Phase 1 app does not depend on n8n.

## Run locally

1. From the repo root, install the app with `npm ci`. Start the app at
   `http://127.0.0.1:3000` in fixture mode (no API key is needed):

   ```powershell
   $env:QUOTE_EXTRACTOR = 'fixture'
   npm run dev -- --hostname 127.0.0.1 --port 3000
   ```

2. In a second terminal, start a local n8n instance on loopback only.
   Use a Node release supported by the n8n version you choose. See the [n8n
   npm installation guide](https://docs.n8n.io/hosting/installation/npm/).
   The example uses Node 24 and n8n 2.50.7:

   ```powershell
   $env:N8N_LISTEN_ADDRESS = '127.0.0.1'
   $env:N8N_HOST = '127.0.0.1'
   $env:N8N_DIAGNOSTICS_ENABLED = 'false'
   npx --yes n8n@2.50.7
   ```

3. In n8n at `http://127.0.0.1:5678`, use **Import from File** and select
   `integrations/n8n/quote-intake.json`. If Next.js uses another port, edit
   the fixed URL field of **Next.js intake API**. The webhook caller must
   never control that URL. Save and publish the workflow on your **local**
   n8n instance only; do not expose the unauthenticated demo webhook through
   a tunnel, reverse proxy or remote host.
4. From the repo root, run the smoke check:

   ```powershell
   node integrations/n8n/smoke-test.mjs
   ```

   Optional arguments override the published webhook URL and the direct Next
   intake URL, in that order. The check sends synthetic Thai requests through
   actual n8n and directly to Next and asserts identical status and JSON:
   a priced office SKU (`OF-A480`, 129 THB × 2 = 258 THB), and rejected
   invalid catalog (HTTP 400). It never sends any real customer information.

## Verification

[Actual local n8n execution and Next.js API results](../../docs/verification/issue-8-n8n-intake.png)

The workflow was imported and activated on an isolated n8n 1.110.1 instance
(Node 22.13.0), bound only to loopback. Both smoke cases matched the actual
Next.js fixture API status and full response body. The existing app suite
passed 35/35. No external accounts or real customer data were used.

The npm registry used on the verification machine could not resolve a
transitive dependency of n8n 2.50.7. The older version above was used only for
this local smoke test, not as a production version recommendation. When
reproducing with 1.x, use **Active** instead of **Publish**. If the optional
public management API fails to start in that npm setup, set
`N8N_PUBLIC_API_DISABLED=true` before starting n8n; the local workflow
webhook does not need that management API.
