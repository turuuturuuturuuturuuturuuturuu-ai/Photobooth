// GET /api/verify?d=DATA&s=SIG → { ok } — confirms an invitation link was paid for
const { send, sign, same, mode } = require("./_qpay");
module.exports = (req, res) => {
  const url = new URL(req.url, "http://x");
  const d = url.searchParams.get("d") || "", s = url.searchParams.get("s") || "";
  if (mode() === "off") return send(res, 200, { ok: true });            // payments off → every link is clean
  if (!/^[A-Za-z0-9_-]{1,6000}$/.test(d) || !/^[A-Za-z0-9_-]{10,40}$/.test(s)) return send(res, 200, { ok: false });
  return send(res, 200, { ok: same(sign(d), s) });
};
