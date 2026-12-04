# Quote Desk · Fastwork demo

Issue #1 only: read a quote request, identify product/quantity/unit, and make a draft from one of three fictional catalogs. Next.js owns all SKU matching and pricing. A stock-only question does not create a draft. Unmatched or ambiguous items are not priced. There are no actual orders, emails, PDF downloads, data persistence, or external integrations in this slice.

```sh
npm ci
npm test
npm run dev
```

Open http://localhost:3000. Select a catalog and try its sample or enter fictional text. The default `fixture` is a limited deterministic reader, clearly flagged in the interface, not a language model. It is suitable for replaying the demo, not for arbitrary requests.

To test real extraction locally, copy `.env.example` to `.env.local`, choose `QUOTE_EXTRACTOR=ollama`, start Ollama and pull `iapp/chinda-qwen3-4b`. Alternatively use `QUOTE_EXTRACTOR=typhoon` and set a local `TYPHOON_API_KEY`. Use fictional messages only; never commit a key. Model failure leaves the current draft unchanged and shows a retry error. Do not deploy the hosted live mode publicly before implementing request controls in Issue #7.

Confirmed for this slice: production build, fixture and catalog logic, unmatched fields, stock-only intent, and browser interaction. Acceptance against a real Thai model is still open. This prototype does not decide which provider to use.
