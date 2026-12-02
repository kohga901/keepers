const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createLoader } = require('./helpers/load.cjs');
const { createHandler, createPriceAlertEmail } = createLoader({}, { Request, Response, AbortSignal })(
  '../supabase/functions/price-alert-emails/handler.ts');
const secretKey = 'sb_secret_test-only';
const config = { SUPABASE_SECRET_KEYS: JSON.stringify({ default: secretKey }), SUPABASE_URL: 'https://example.supabase.co',
  RESEND_API_KEY: 'provider-secret', PRICE_ALERT_EMAIL_FROM: 'Keepers <alerts@example.com>' };
const incoming = (key = secretKey) => new Request('https://example.com', {
  method: 'POST', headers: { apikey: key } });
const job = { notification_id: 'notice-1', lease_id: 'lease-1', recipient: 'alice@example.com',
  item_name: 'Linen shirt', price: '25.00', target_price: '30.00', direction: 'decrease',
  item_img: 'https://example.com/shirt.jpg' };

test('email explains the alert, shows the item photo and both prices, and points to Keepers', () => {
  for (const [direction, priceUpdate] of [
    ['increase', 'The price rose to'], ['decrease', 'The price dropped to'], [null, 'The latest price is'],
  ]) {
    const email = createPriceAlertEmail({ ...job, direction });
    assert.equal(email.subject, 'Keepers price alert for Linen shirt');
    for (const body of [email.text, email.html]) {
      assert.ok(body.includes('You set a price alert for Linen shirt in Keepers.'));
      assert.ok(body.includes('Settings → Notifications → Price alert emails'));
    }
    assert.ok(email.text.includes(`${priceUpdate} $25.00. Your target was $30.00.`));
    assert.ok(email.html.includes(`${priceUpdate} <strong>$25.00</strong>. Your target was $30.00.`));
    assert.ok(email.text.includes('https://keepers.fashion/'));
    assert.deepEqual([...email.html.matchAll(/href="([^"]+)"/g)].map(match => match[1]), ['https://keepers.fashion/']);
    assert.ok(email.html.includes(`<img src="${job.item_img}" alt="Linen shirt"`));
  }
});

test('email normalizes line breaks in catalog names and escapes the HTML', () => {
  const email = createPriceAlertEmail({ ...job, item_name: '  <img src=x onerror="bad">\r\n& Shirt  ',
    item_img: 'https://example.com/shirt.jpg?a=1&b="bad"' });
  assert.equal(email.subject, 'Keepers price alert for <img src=x onerror="bad"> & Shirt');
  assert.ok(email.html.includes('&lt;img src=x onerror=&quot;bad&quot;&gt; &amp; Shirt'));
  assert.ok(email.html.includes('?a=1&amp;b=%22bad%22'));
  assert.ok(!email.html.includes('<img src=x'));
  assert.equal(createPriceAlertEmail({ ...job, item_name: '  ' }).subject, 'Keepers price alert for an item you watch');
});

test('missing or unsafe product photos leave the alert readable', () => {
  for (const item_img of [null, '', 'not a URL', 'javascript:alert(1)', 'data:image/png;base64,abc', 'http://example.com/image.jpg', 'https://user:password@example.com/image.jpg']) {
    const email = createPriceAlertEmail({ ...job, item_img });
    assert.doesNotMatch(email.html, /<img\b/);
    assert.ok(email.html.includes('You set a price alert for Linen shirt in Keepers.'));
  }
});

test('email endpoint rejects public/user calls and leaves queue untouched without provider secrets', async () => {
  let calls = 0;
  const handler = createHandler(name => config[name], async () => { calls++; });
  assert.equal((await handler(incoming('user-jwt'))).status, 401);
  assert.equal((await handler(incoming('sb_publishable_public'))).status, 401);
  assert.equal((await handler(incoming('sb_secret_wrong'))).status, 401);
  assert.equal((await handler(new Request('https://example.com', {
    method: 'POST', headers: { Authorization: `Bearer ${secretKey}` },
  }))).status, 401);
  assert.equal((await handler(new Request('https://example.com'))).status, 401);
  const missing = createHandler(name => name === 'RESEND_API_KEY' ? undefined : config[name], async () => { calls++; });
  assert.equal((await missing(incoming())).status, 503);
  assert.equal(calls, 0);
});

test('missing or malformed runtime secret keys fail closed without queue access', async () => {
  for (const value of [undefined, '{bad json', 'null', '{}', '{"default":123}', '{"default":"eyJlegacy"}']) {
    let calls = 0;
    const handler = createHandler(name => name === 'SUPABASE_SECRET_KEYS' ? value : config[name], async () => { calls++; });
    assert.equal((await handler(incoming())).status, 503);
    assert.equal(calls, 0);
  }
});

test('email delivery uses persisted recipient, stable idempotency key and acknowledges only success', async () => {
  const calls = [];
  const handler = createHandler(name => config[name], async (url, options) => {
    calls.push({ url, options, body: JSON.parse(options.body) });
    if (url.endsWith('claim_price_alert_emails')) return Response.json([job]);
    if (url.endsWith('price_alert_email_allowed')) return Response.json(true);
    if (url === 'https://api.resend.com/emails') return Response.json({ id: 'provider-id' });
    return new Response('null');
  });
  assert.deepEqual(await (await handler(incoming())).json(), { processed: 1, sent: 1 });
  assert.equal(calls[0].options.headers.apikey, secretKey);
  assert.equal(calls[0].options.headers.Authorization, undefined);
  assert.equal(calls[2].options.headers['Idempotency-Key'], 'price-alert/notice-1');
  assert.deepEqual(calls[2].body.to, ['alice@example.com']);
  assert.equal(calls[2].body.from, config.PRICE_ALERT_EMAIL_FROM);
  const email = createPriceAlertEmail(job);
  assert.equal(calls[2].body.subject, email.subject);
  assert.equal(calls[2].body.text, email.text);
  assert.equal(calls[2].body.html, email.html);
  assert.deepEqual(calls[3].body, { p_notification_id: 'notice-1', p_lease_id: 'lease-1', p_error: null });
});

test('provider rejection/timeouts leave retryable jobs and do not report a successful send', async () => {
  for (const mode of ['reject', 'timeout', 'invalid']) {
    let finished;
    const handler = createHandler(name => config[name], async (url, options) => {
      if (url.endsWith('claim_price_alert_emails')) return Response.json([job]);
      if (url.endsWith('price_alert_email_allowed')) return Response.json(true);
      if (url === 'https://api.resend.com/emails') {
        if (mode === 'timeout') throw new Error('timeout');
        return mode === 'invalid' ? Response.json({}) : new Response('private error', { status: 429 });
      }
      finished = JSON.parse(options.body);
      return new Response('null');
    });
    const response = await handler(incoming());
    assert.deepEqual(await response.json(), { processed: 1, sent: 0 });
    assert.equal(finished.p_error, mode === 'reject' ? 'provider_http_429' :
      mode === 'timeout' ? 'provider_request_failed' : 'provider_invalid_response');
  }
});

test('queue failures stop processing so the lease can expire safely', async () => {
  let providerCalls = 0;
  const handler = createHandler(name => config[name], async url => {
    if (url === 'https://api.resend.com/emails') { providerCalls++; return Response.json({ id: 'sent' }); }
    if (url.endsWith('claim_price_alert_emails')) return Response.json([job, job]);
    if (url.endsWith('price_alert_email_allowed')) return Response.json(true);
    return new Response('database unavailable', { status: 500 });
  });
  assert.equal((await handler(incoming())).status, 500);
  assert.equal(providerCalls, 1);
});

test('opt-out after claiming prevents provider delivery', async () => {
  const calls = [];
  const handler = createHandler(name => config[name], async url => {
    calls.push(url);
    if (url.endsWith('claim_price_alert_emails')) return Response.json([job]);
    if (url.endsWith('price_alert_email_allowed')) return Response.json(false);
    throw new Error('Unexpected send');
  });
  assert.deepEqual(await (await handler(incoming())).json(), { processed: 1, sent: 0 });
  assert.equal(calls.length, 2);
});
