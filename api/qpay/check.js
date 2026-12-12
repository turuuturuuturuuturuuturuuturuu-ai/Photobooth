// GET /api/qpay/check?id=INVOICE_ID&product=premium → { paid }
// GET /api/qpay/check?id=INVOICE_ID&product=lace|noir|tmpl|ny|card&sign=DATA&bind=BIND → { paid, sig? }
// A signature is only given for the product and the invitation that the invoice was created for.
const { PRICES, SIGNED, mode, qpay, send, validId, validData, sign, same, bindFor } = require("../_qpay");

module.exports = async (req, res) => {
  const url = new URL(req.url, "http://x");
  const id = url.searchParams.get("id");
  if (!validId(id)) return send(res, 400, { error: "bad id" });
  const product = Object.prototype.hasOwnProperty.call(PRICES, url.searchParams.get("product")) ? url.searchParams.get("product") : "premium";
  const data = url.searchParams.get("sign");
  if (data && !validData(data)) return send(res, 400, { error: "bad data" });
  if (data && (!SIGNED.includes(product) || !same(bindFor(id, product, data), url.searchParams.get("bind") || ""))) return send(res, 400, { error: "bad bind" });
  const done = paid => send(res, 200, paid && data ? { paid, sig: sign(data) } : { paid });
  const m = mode();
  if (m === "demo") return done(id.startsWith("demo-") && url.searchParams.get("simulate") === "1");
  if (m === "off" || id.startsWith("demo-")) return done(false);
  try {
    const r = await qpay("/v2/payment/check", { object_type: "INVOICE", object_id: id, offset: { page_number: 1, page_limit: 100 } });
    const paid = (r.rows || []).some(p => p.payment_status === "PAID") && Number(r.paid_amount || 0) >= PRICES[product];
    return done(paid);
  } catch (e) {
    console.error(e);
    return send(res, 502, { paid: false, error: "check failed" });
  }
};
