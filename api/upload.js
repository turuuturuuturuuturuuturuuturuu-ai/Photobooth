// Stores one invitation photo in Vercel Blob and returns its public URL.
// The browser resizes photos before sending, so bodies stay small.
const MAX = 1.5 * 1024 * 1024;
const TYPES = { jpg: [0xff, 0xd8, 0xff], png: [0x89, 0x50, 0x4e, 0x47], webp: [0x52, 0x49, 0x46, 0x46] };
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

function kind(buf) {
  for (const [k, sig] of Object.entries(TYPES)) if (sig.every((b, i) => buf[i] === b)) {
    // "RIFF" alone also matches WAV/AVI files — a WebP has "WEBP" at bytes 8–11
    if (k === "webp" && buf.toString("ascii", 8, 12) !== "WEBP") return null;
    return k;
  }
  return null;
}
async function readBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX) throw new Error("too_big"); chunks.push(c); }
  return Buffer.concat(chunks);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(JSON.stringify({ error: "method" })); }
  if (!process.env.BLOB_READ_WRITE_TOKEN) { res.statusCode = 503; return res.end(JSON.stringify({ error: "storage_not_configured" })); }
  try {
    const buf = await readBody(req);
    if (buf.length > MAX) throw new Error("too_big");
    const k = kind(buf);
    if (!k) { res.statusCode = 415; return res.end(JSON.stringify({ error: "not_image" })); }
    const { put } = require("@vercel/blob");
    const blob = await put(`invites/photo.${k}`, buf, { access: "public", contentType: MIME[k], addRandomSuffix: true });
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ url: blob.url }));
  } catch (e) {
    res.statusCode = e.message === "too_big" ? 413 : 500;
    res.end(JSON.stringify({ error: e.message === "too_big" ? "too_big" : "upload_failed" }));
  }
};
