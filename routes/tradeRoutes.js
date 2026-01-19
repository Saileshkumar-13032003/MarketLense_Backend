const express = require("express");
const router = express.Router();
const {
  executeTrade,
  getUserTrades,
  getTradeDetails,
} = require("../controllers/tradeController");
const auth = require("../middleware/authMiddleware"); // Using your project's auth middleware

/**
 * @route   POST /api/trades/execute
 * @desc    Execute a BUY or SELL order
 * @access  Private (User)
 */
router.post("/execute", auth, executeTrade);

/**
 * @route   GET /api/trades/my-history
 * @desc    Get the logged-in user's personal trade history
 * @access  Private (User)
 */
router.get("/my-history", auth, getUserTrades);

/**
 * @route   GET /api/trades/:id
 * @desc    Get specific details for a single trade
 * @access  Private (User/Admin)
 */
router.get("/:id", auth, getTradeDetails);

module.exports = router;

// const express = require("express");
// const router = express.Router();
// const { executeTrade } = require("../controllers/tradeController");
// const { protect } = require("../middleware/authMiddleware"); // Your auth checker

// // All routes in this file will now require a valid token
// router.post("/execute", protect, executeTrade);

// module.exports = router;
