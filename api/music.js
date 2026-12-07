// Issues short-lived Vercel Blob client tokens so the browser can upload
// the couple's own song (MP3/M4A) straight to Blob storage.
// Files are too big for a normal function body, hence the client upload.
const MAX = 12 * 1024 * 1024;
const TYPES = ["audio/mpeg", "audio/mp3", "audio/mp4", "audio/x-m4a", "audio/aac"];

async function readJson(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 64 * 1024) throw new Error("too_big"); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(JSON.stringify({ error: "method" })); }
  if (!process.env.BLOB_READ_WRITE_TOKEN) { res.statusCode = 503; return res.end(JSON.stringify({ error: "storage_not_configured" })); }
  try {
    const body = await readJson(req);
    if (!body || body.type !== "blob.generate-client-token") { res.statusCode = 400; return res.end(JSON.stringify({ error: "bad_request" })); }
    const { handleUpload } = require("@vercel/blob/client");
    const out = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^music\/song\.(mp3|m4a)$/.test(pathname)) throw new Error("bad_path");
        return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX, addRandomSuffix: true };
      },
    });
    res.end(JSON.stringify(out));
  } catch (e) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: "token_failed" }));
  }
};
