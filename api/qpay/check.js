// GET /api/qpay/check?id=INVOICE_ID → { paid: true|false }   (the page polls this)
const { PRICE, mode, qpay, send, validId } = require("../_qpay");

module.exports = async (req, res) => {
  const url = new URL(req.url, "http://x");
  const id = url.searchParams.get("id");
  if (!validId(id)) return send(res, 400, { error: "bad id" });
  const m = mode();
  if (m === "demo") return send(res, 200, { paid: id.startsWith("demo-") && url.searchParams.get("simulate") === "1" });
  if (m === "off" || id.startsWith("demo-")) return send(res, 200, { paid: false });
  try {
    const r = await qpay("/v2/payment/check", { object_type: "INVOICE", object_id: id, offset: { page_number: 1, page_limit: 100 } });
    const paid = (r.rows || []).some(p => p.payment_status === "PAID") && Number(r.paid_amount || 0) >= PRICE;
    return send(res, 200, { paid });
  } catch (e) {
    console.error(e);
    return send(res, 502, { paid: false, error: "check failed" });
  }
};
