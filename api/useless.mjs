// Stripe sends signed paid invoices directly to the Cloudflare Worker. This
// public endpoint returns only the two approved hosted destinations.
const statusURL = 'https://erynlasgalen.com/api/useless/status';
const portal = 'https://billing.stripe.com/p/login/bJe6oGasYeo3gDqeZzdEs00';
const checkout = 'https://buy.stripe.com/00w3cugRm3Jpcna18JdEs01';
const headers = { 'Cache-Control': 'no-store' };

export default {
  async fetch(request) {
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    let ready = false;
    try {
      const res = await fetch(statusURL, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const info = await res.json();
        ready = info.mode === 'live' && info.checkout === checkout && info.portal === portal;
      }
    } catch {
      // Unavailable delivery must not block cancellation.
    }
    return Response.json({ mode: ready ? 'live' : 'paused', portal, checkout: ready ? checkout : null }, { headers });
  }
};
