// POST /api/qpay/invoice  body: {"product":"premium"|"lace"} → QPay invoice with QR + bank app links
const crypto = require("crypto");
const { INVOICE_CODE, PRICES, NAMES, mode, qpay, send } = require("../_qpay");

const readBody = req => new Promise(r => { if (req.body && typeof req.body === "object") return r(req.body); let b = ""; req.on("data", c => { b += c; if (b.length > 2000) req.destroy(); }); req.on("end", () => { try { r(JSON.parse(b || "{}")); } catch { r({}); } }); });

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  const m = mode();
  if (m === "off") return send(res, 400, { error: "Payments are off" });
  const body = await readBody(req);
  const product = Object.prototype.hasOwnProperty.call(PRICES, body.product) ? body.product : "premium";
  const amount = PRICES[product];
  const ref = "PB" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex");
  if (m === "demo") return send(res, 200, { invoice_id: "demo-" + ref, demo: true, amount, product, urls: [], qr_image: null });
  try {
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const inv = await qpay("/v2/invoice", {
      invoice_code: INVOICE_CODE,
      sender_invoice_no: ref,
      invoice_receiver_code: "terminal",
      invoice_description: NAMES[product],
      amount,
      callback_url: `https://${host}/api/qpay/callback?ref=${ref}`,
    });
    const urls = (inv.urls || []).map(u => ({ name: String(u.name || ""), logo: String(u.logo || ""), link: String(u.link || "") }));
    return send(res, 200, { invoice_id: inv.invoice_id, qr_image: inv.qr_image || null, short_url: inv.qPay_shortUrl || null, urls, amount, product });
  } catch (e) {
    console.error(e);
    return send(res, 502, { error: "Нэхэмжлэх үүсгэж чадсангүй" });
  }
};
