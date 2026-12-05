import assert from 'node:assert/strict';

const [webhookUrl = 'http://127.0.0.1:5678/webhook/quote-intake',
  intakeUrl = 'http://127.0.0.1:3000/api/intake'] = process.argv.slice(2);

async function post(url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45000),
  });
  return { status: res.status, body: await res.json() };
}

const cases = [{
  label: 'Matched SKU and catalog price',
  status: 200,
  payload: {
    catalog: 'office',
    message: 'ขอราคา กระดาษ A4 80 แกรม 2 รีม',
  },
  verify(body) {
    assert.equal(body.intent, 'quote');
    assert.deepEqual(body.items.map(({ sku, unitPrice, lineTotal }) =>
      ({ sku, unitPrice, lineTotal })), [{ sku: 'OF-A480', unitPrice: 129, lineTotal: 258 }]);
    return body.items[0];
  },
}, {
  label: 'Invalid catalog rejected',
  status: 400,
  payload: {
    catalog: 'invalid',
    message: 'ขอราคา กระดาษ A4 80 แกรม 2 รีม',
  },
  verify(body) {
    assert.equal(typeof body.error, 'string');
    return body;
  },
}];

for (const { label, status, payload, verify } of cases) {
  const direct = await post(intakeUrl, payload);
  const bridged = await post(webhookUrl, payload);
  assert.equal(direct.status, status);
  assert.deepEqual(bridged, direct);
  console.log(`${label} | Next HTTP ${direct.status} | n8n HTTP ${bridged.status}`);
  console.log(JSON.stringify(verify(bridged.body)));
}
console.log('PASS: Both webhook results match the Next intake API exactly.');
