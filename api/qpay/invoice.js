// POST /api/qpay/invoice → creates a QPay invoice and returns QR + bank app links
const crypto = require("crypto");
const { INVOICE_CODE, PRICE, mode, qpay, send } = require("../_qpay");

module.exports = async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  const m = mode();
  if (m === "off") return send(res, 400, { error: "Payments are off" });
  const ref = "PB" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex");
  if (m === "demo") return send(res, 200, { invoice_id: "demo-" + ref, demo: true, amount: PRICE, urls: [], qr_image: null });
  try {
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const inv = await qpay("/v2/invoice", {
      invoice_code: INVOICE_CODE,
      sender_invoice_no: ref,
      invoice_receiver_code: "terminal",
      invoice_description: "Photobooth премиум хүрээ",
      amount: PRICE,
      callback_url: `https://${host}/api/qpay/callback?ref=${ref}`,
    });
    const urls = (inv.urls || []).map(u => ({ name: String(u.name || ""), logo: String(u.logo || ""), link: String(u.link || "") }));
    return send(res, 200, { invoice_id: inv.invoice_id, qr_image: inv.qr_image || null, short_url: inv.qPay_shortUrl || null, urls, amount: PRICE });
  } catch (e) {
    console.error(e);
    return send(res, 502, { error: "Нэхэмжлэх үүсгэж чадсангүй" });
  }
};
