// POST /api/qpay/invoice  body: {"product":"premium"} or {"product":"lace|noir|tmpl|ny|card","data":"<invitation #d=…>"}
// → QPay invoice with QR + bank app links. For signed products it also returns `bind`,
//   which ties this invoice to that one product and that one invitation.
const crypto = require("crypto");
const { INVOICE_CODE, PRICES, NAMES, SIGNED, mode, qpay, send, validData, bindFor } = require("../_qpay");

const readBody = req => new Promise(r => {
  if (req.body && typeof req.body === "object") return r(req.body);
  if (typeof req.body === "string") { try { return r(JSON.parse(req.body)); } catch { return r({}); } }
  let b = "", done = false;
  const end = v => { if (!done) { done = true; r(v); } };
  req.on("data", c => { b += c; if (b.length > 10000) { end({}); req.destroy(); } });
  req.on("end", () => { try { end(JSON.parse(b || "{}")); } catch { end({}); } });
  req.on("error", () => end({}));
});

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  const m = mode();
  if (m === "off") return send(res, 400, { error: "Payments are off" });
  const body = await readBody(req);
  const product = Object.prototype.hasOwnProperty.call(PRICES, body.product) ? body.product : "premium";
  const signed = SIGNED.includes(product);
  if (signed && !validData(body.data)) return send(res, 400, { error: "bad data" });
  const amount = PRICES[product];
  const ref = "PB" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex");
  const withBind = (id, o) => (signed ? { ...o, bind: bindFor(id, product, body.data) } : o);
  if (m === "demo") { const id = "demo-" + ref; return send(res, 200, withBind(id, { invoice_id: id, demo: true, amount, product, urls: [], qr_image: null })); }
  try {
    const host = process.env.SITE_HOST || req.headers["x-forwarded-host"] || req.headers.host;
    const inv = await qpay("/v2/invoice", {
      invoice_code: INVOICE_CODE,
      sender_invoice_no: ref,
      invoice_receiver_code: "terminal",
      invoice_description: NAMES[product],
      amount,
      callback_url: `https://${host}/api/qpay/callback?ref=${ref}`,
    });
    const urls = (inv.urls || []).map(u => ({ name: String(u.name || ""), logo: String(u.logo || ""), link: String(u.link || "") }));
    return send(res, 200, withBind(inv.invoice_id, { invoice_id: inv.invoice_id, qr_image: inv.qr_image || null, short_url: inv.qPay_shortUrl || null, urls, amount, product }));
  } catch (e) {
    console.error(e);
    return send(res, 502, { error: "Нэхэмжлэх үүсгэж чадсангүй" });
  }
};
