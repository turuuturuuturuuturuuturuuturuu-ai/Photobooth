// Shared QPay helper. Secrets come only from Vercel Environment Variables — never from the page.
const BASE = (process.env.QPAY_BASE_URL || "https://merchant-sandbox.qpay.mn").replace(/\/+$/, "");
const USER = process.env.QPAY_USERNAME || "";
const PASS = process.env.QPAY_PASSWORD || "";
const INVOICE_CODE = process.env.QPAY_INVOICE_CODE || "";
const num = (v, d) => Math.max(100, parseInt(v || String(d), 10) || d);
// ₮ prices per product — change them in Vercel → Settings → Environment Variables
const PRICES = {
  premium: num(process.env.PRICE_MNT, 3000),        // premium frames / themes (24h unlock)
  lace: num(process.env.PRICE_LACE_MNT, 29000),     // one wedding invitation website
  noir: num(process.env.PRICE_NOIR_MNT, 39000),     // photo wedding invitation (Noir)
  tmpl: num(process.env.PRICE_TMPL_MNT, 35000),     // multi-theme invitation (/t/)
  ny: num(process.env.PRICE_NY_MNT, 35000),         // New Year party invitation (/ny/)
  card: num(process.env.PRICE_CARD_MNT, 9900),      // 3D New Year greeting card (/card/)
};
const PRICE = PRICES.premium;
const NAMES = { premium: "Премиум загвар", lace: "Хуримын урилга (Lace)", noir: "Зурагтай хуримын урилга (Noir)", tmpl: "Хуримын урилга (загварууд)", ny: "Шинэ жилийн урилга", card: "Шинэ оны 3D мэндчилгээ" };
const HOURS = Math.max(1, parseInt(process.env.UNLOCK_HOURS || "24", 10) || 24);       // how long premium stays open

const hasCreds = () => !!(USER && PASS && INVOICE_CODE);
// live/sandbox = real QPay · demo = fake payments for testing (PAYWALL=demo) · off = everything free
function mode() {
  if ((process.env.PAYWALL || "").toLowerCase() === "off") return "off";
  if (hasCreds()) return BASE.includes("sandbox") ? "sandbox" : "live";
  if ((process.env.PAYWALL || "").toLowerCase() === "demo") return "demo";
  return "off";
}

let cache = { token: null, exp: 0 };
async function token() {
  if (cache.token && Date.now() < cache.exp) return cache.token;
  const r = await fetch(BASE + "/v2/auth/token", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(USER + ":" + PASS).toString("base64"), "Content-Type": "application/json" },
  });
  if (!r.ok) throw new Error("QPay auth failed: " + r.status);
  const j = await r.json();
  if (!j.access_token) throw new Error("QPay auth: no access_token");
  cache = { token: j.access_token, exp: Date.now() + 20 * 60 * 1000 };
  return cache.token;
}

async function qpay(path, body, method = "POST", retried = false) {
  const r = await fetch(BASE + path, {
    method,
    headers: { Authorization: "Bearer " + (await token()), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  // token expired or revoked early → get a fresh one and try once more
  if (r.status === 401 && !retried) { cache = { token: null, exp: 0 }; return qpay(path, body, method, true); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j && (j.message || j.error_code)) || "QPay error " + r.status);
  return j;
}

// Signs a paid invitation so its link shows without the demo banner. Verify through /api/verify.
const crypto = require("crypto");
const SECRET = process.env.SIGN_SECRET || PASS || "demo-only-secret";
const sign = data => crypto.createHmac("sha256", SECRET).update(String(data)).digest("base64url").slice(0, 24);
const sha = data => crypto.createHash("sha256").update(String(data)).digest("base64url");
// Products whose links get signed after payment (everything except the 24h "premium" unlock).
const SIGNED = Object.keys(PRICES).filter(k => k !== "premium");
// Ties one invoice to one product + one invitation, so a paid invoice can't sign a dearer product or other invitations.
const bindFor = (invoiceId, product, data) => sign("bind:" + invoiceId + ":" + product + ":" + sha(data));
const validData = d => typeof d === "string" && /^[A-Za-z0-9_-]{1,6000}$/.test(d);
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

const send = (res, code, obj) => { res.statusCode = code; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(obj)); };
const validId = id => typeof id === "string" && /^[A-Za-z0-9_-]{6,80}$/.test(id);

module.exports = { BASE, INVOICE_CODE, PRICE, PRICES, NAMES, HOURS, SIGNED, mode, qpay, send, validId, validData, sign, same, bindFor };
