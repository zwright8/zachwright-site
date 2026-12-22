import {handle} from './_lib/useless.mjs';
// Keep the original body intact for Stripe's webhook signature verification.
export default { fetch(request) { return handle(request,process.env); } };
