const { PRICE, HOURS, mode, send } = require("./_qpay");
module.exports = (req, res) => send(res, 200, { mode: mode(), price: PRICE, hours: HOURS });
