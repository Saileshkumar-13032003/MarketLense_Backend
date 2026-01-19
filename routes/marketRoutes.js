const express = require("express");
const router = express.Router();

const { binanceKlines, forexRate } = require("../controllers/priceData");

// Binance (Spot + Futures)
router.get("/binance/klines", binanceKlines);

// Forex
router.get("/forex", forexRate);

module.exports = router;
