// The retired storefront no longer advertises checkout links.
// Existing fulfillment callbacks and receipts remain available.
module.exports = async function handler(_req, res) {
    res.statusCode = 410;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: false, error: "Store closed." }));
};
