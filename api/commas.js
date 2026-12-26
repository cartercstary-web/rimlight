// Commas tells this address about payments and refunds. The secret that proves it is really them comes from the hosting settings.
import { hook } from '../server/orders.js';
import { fromEnv } from '../server/store.js';
const E = process.env;
export async function POST(request) {
  try { const r = await hook(await request.text(), request.headers.get('x-webhook-signature'), fromEnv(E), E.COMMAS_WEBHOOK_SECRET, E.COMMAS_PRODUCT); return Response.json(r.body, { status: r.status }); }
  catch (e) { console.error('commas message failed', e.message); return Response.json({ ok: false }, { status: 500 }); }
}
