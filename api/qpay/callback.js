// QPay calls this when a payment completes. The page confirms through /api/qpay/check, so we just acknowledge.
module.exports = (req, res) => {
  console.log("QPay callback", req.method, req.url);
  res.statusCode = 200; res.setHeader("Content-Type", "text/plain"); res.end("SUCCESS");
};
