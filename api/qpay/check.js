// GET /api/qpay/check?id=INVOICE_ID&product=premium|lace[&sign=DATA] → { paid, sig? }
const { PRICES, mode, qpay, send, validId, sign } = require("../_qpay");

module.exports = async (req, res) => {
  const url = new URL(req.url, "http://x");
  const id = url.searchParams.get("id");
  if (!validId(id)) return send(res, 400, { error: "bad id" });
  const product = Object.prototype.hasOwnProperty.call(PRICES, url.searchParams.get("product")) ? url.searchParams.get("product") : "premium";
  const data = url.searchParams.get("sign");
  if (data && !/^[A-Za-z0-9_-]{1,6000}$/.test(data)) return send(res, 400, { error: "bad data" });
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
