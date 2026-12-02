type Job = {
  notification_id: string;
  lease_id: string;
  recipient: string;
  item_name: string;
  price: number;
  target_price: number;
  direction: 'increase' | 'decrease' | null;
  item_img: string | null;
};

const keepersUrl = 'https://keepers.fashion/';

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function createPriceAlertEmail(job: Job) {
  const item = job.item_name.replace(/\s+/g, ' ').trim() || 'an item you watch';
  const price = `$${Number(job.price).toFixed(2)}`;
  const target = `$${Number(job.target_price).toFixed(2)}`;
  const priceUpdate = job.direction === 'increase' ? 'The price rose to'
    : job.direction === 'decrease' ? 'The price dropped to' : 'The latest price is';
  const reason = `You set a price alert for ${item} in Keepers.`;
  const preferences = 'To turn off these emails, go to Settings → Notifications → Price alert emails in Keepers.';
  let image = '';
  try {
    const url = new URL(job.item_img ?? '');
    if (url.protocol === 'https:' && !url.username && !url.password) {
      image = '<div align="center" style="margin:24px 0;">' +
        '<table role="presentation" align="center" width="320" cellpadding="0" cellspacing="0" style="width:100%;max-width:320px;table-layout:fixed;border:1px solid #bec8c0;background-color:#ffffff;">' +
        '<tr><td height="16" style="height:16px;font-size:0;line-height:0;">&nbsp;</td></tr>' +
        '<tr><td align="center" style="text-align:center;">' +
        `<img src="${escapeHtml(url.href)}" alt="${escapeHtml(item)}" width="318" style="display:block;margin:0 auto;width:auto;max-width:100%;height:auto;max-height:480px;" />` +
        '</td></tr><tr><td height="24" style="height:24px;font-size:0;line-height:0;">&nbsp;</td></tr>' +
        '</table></div>';
    }
  } catch { /* Items without a valid image still receive their price alert. */ }

  return {
    subject: `Keepers price alert for ${item}`,
    text: [
      reason,
      `${priceUpdate} ${price}. Your target was ${target}.`,
      `Open Keepers at ${keepersUrl} and tap the bell to see your price alerts.`,
      preferences,
    ].join('\n\n'),
    html: '<!doctype html><html lang="en"><head><meta charset="utf-8" />' +
      '<meta name="viewport" content="width=device-width, initial-scale=1" /></head>' +
      '<body style="margin:0;padding:24px;background:#ffffff;color:#18211e;font-family:Arial,sans-serif;">' +
      '<div style="max-width:520px;margin:0 auto;border-top:4px solid #1e6b4c;line-height:1.6;overflow-wrap:anywhere;">' +
      '<p style="font-size:17px;font-weight:bold;color:#1e6b4c;margin:16px 0 20px;">Keepers</p>' +
      '<h1 style="font-size:26px;line-height:1.3;margin:0 0 16px;">Your price alert</h1>' +
      `<p>${escapeHtml(reason)}</p>` +
      `<p>${priceUpdate} <strong>${price}</strong>. Your target was ${target}.</p>` +
      image +
      `<p>Open Keepers at <a href="${keepersUrl}" style="color:#1e6b4c;text-decoration:underline;">keepers.fashion</a> and tap the bell to see your price alerts.</p>` +
      `<p style="border-top:1px solid #d9e2dc;margin:24px 0 0;padding-top:16px;font-size:14px;color:#526b5c;">${preferences}</p>` +
      '</div></body></html>',
  };
}

export function createHandler(env: (name: string) => string | undefined, request = fetch) {
  return async (incoming: Request): Promise<Response> => {
    // Supabase injects the project's named API keys. Fail closed if unavailable.
    let serviceKey: unknown;
    try {
      serviceKey = JSON.parse(env('SUPABASE_SECRET_KEYS') ?? '{}')?.default;
    } catch {
      return new Response('Secret key configuration is unavailable', { status: 503 });
    }
    if (typeof serviceKey !== 'string' || !serviceKey.startsWith('sb_secret_')) {
      return new Response('Secret key configuration is unavailable', { status: 503 });
    }
    // Secret keys are not JWTs: authenticate here, with the platform JWT check disabled.
    if (incoming.headers.get('apikey') !== serviceKey) {
      return new Response('Unauthorized', { status: 401 });
    }
    if (incoming.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const url = env('SUPABASE_URL');
    const resendKey = env('RESEND_API_KEY');
    const from = env('PRICE_ALERT_EMAIL_FROM');
    if (!url || !resendKey || !from) {
      // Do not claim jobs until the provider is configured.
      return new Response('Email provider is not configured', { status: 503 });
    }
    const rpc = async (name: string, body: unknown) => {
      const response = await request(`${url}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { apikey: serviceKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error('Queue operation failed');
      const text = await response.text();
      return text ? JSON.parse(text) : null;
    };
    try {
      const jobs: Job[] = await rpc('claim_price_alert_emails', {});
      let sent = 0;
      for (const job of jobs) {
        if (!await rpc('price_alert_email_allowed', {
          p_notification_id: job.notification_id, p_lease_id: job.lease_id,
        })) continue;
        let error: string | null = null;
        try {
          const response = await request('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json',
              'Idempotency-Key': `price-alert/${job.notification_id}`,
            },
            body: JSON.stringify({
              from, to: [job.recipient], ...createPriceAlertEmail(job),
            }),
            signal: AbortSignal.timeout(15_000),
          });
          if (!response.ok) error = `provider_http_${response.status}`;
          else if (!(await response.json()).id) error = 'provider_invalid_response';
        } catch {
          error = 'provider_request_failed';
        }
        await rpc('finish_price_alert_email', {
          p_notification_id: job.notification_id, p_lease_id: job.lease_id, p_error: error,
        });
        if (error === null) sent++;
      }
      return Response.json({ processed: jobs.length, sent });
    } catch {
      // Failed leases become eligible again after five minutes. Never expose provider errors/PII.
      console.error('Price alert email queue operation failed');
      return new Response('Queue operation failed', { status: 500 });
    }
  };
}
