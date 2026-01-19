const axios = require("axios");

// ===============================
// BINANCE REST (SPOT + FUTURES)
// ===============================
async function binanceKlines(req, res) {
  try {
    const { symbol, interval = "1m", limit = 50, futures } = req.query;

    const url = futures
      ? "https://fapi.binance.com/fapi/v1/klines"
      : "https://api.binance.com/api/v3/klines";

    const response = await axios.get(url, {
      params: { symbol, interval, limit },
      timeout: 10000,
    });

    return res.json(response.data);
  } catch (err) {
    console.error("Binance REST Error:", err.message);
    return res.status(503).json({ message: "Binance API unreachable" });
  }
}

// ===============================
// FOREX (FREE API)
// ===============================
async function forexRate(req, res) {
  try {
    const { base, quote } = req.query;

    const response = await axios.get("https://api.exchangerate.host/latest", {
      params: { base, symbols: quote },
      timeout: 10000,
    });

    return res.json({
      price: response.data.rates[quote],
    });
  } catch (err) {
    console.error("Forex Error:", err.message);
    return res.status(503).json({ message: "Forex API unreachable" });
  }
}

module.exports = {
  binanceKlines,
  forexRate,
};
