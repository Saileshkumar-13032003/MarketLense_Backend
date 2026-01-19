const User = require("../models/User");
const Trade = require("../models/Trade");
const mongoose = require("mongoose");

// --- 1. EXECUTE TRADE (With Transaction Support) ---
exports.executeTrade = async (req, res) => {
  const { symbol, quantity, price, type } = req.body;
  const userId = req.user.id;

  // Start a session for atomicity (prevents money loss on server crash)
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const user = await User.findById(userId).session(session);
    if (!user) throw new Error("User not found");

    const qty = parseFloat(quantity);
    const cost = qty * price;

    // --- Validation Logic ---
    if (type === "BUY") {
      if (user.balance < cost) {
        await session.abortTransaction();
        return res.status(400).json({ msg: "Insufficient funds" });
      }
      user.balance -= cost;
      user.portfolio.set(symbol, (user.portfolio.get(symbol) || 0) + qty);
    } else if (type === "SELL") {
      const owned = user.portfolio.get(symbol) || 0;
      if (owned < qty) {
        await session.abortTransaction();
        return res.status(400).json({ msg: "Not enough assets" });
      }
      user.balance += cost;
      user.portfolio.set(symbol, owned - qty);
    }

    // --- Database Updates ---
    await user.save({ session });

    // Create Trade Record for Admin Monitor
    const trade = await Trade.create(
      [
        {
          userId,
          username: user.username,
          symbol,
          type,
          quantity: qty,
          price,
          total: cost,
        },
      ],
      { session }
    );

    // Commit all changes
    await session.commitTransaction();
    session.endSession();

    res.json({
      balance: user.balance,
      portfolio: Object.fromEntries(user.portfolio), // Convert Map to plain object for frontend
      trade: trade[0],
    });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    console.error("Trade Error:", err.message);
    res.status(500).json({ msg: "Transaction failed. Please try again." });
  }
};

// --- 2. GET USER TRADE HISTORY ---
// Used by the user to see their own past trades
exports.getUserTrades = async (req, res) => {
  try {
    const trades = await Trade.find({ userId: req.user.id })
      .sort({ createdAt: -1 }) // Newest first
      .limit(50);
    res.json(trades);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching your history" });
  }
};

// --- 3. GET SINGLE TRADE DETAILS ---
exports.getTradeDetails = async (req, res) => {
  try {
    const trade = await Trade.findById(req.params.id);

    if (!trade) return res.status(404).json({ msg: "Trade record not found" });

    // Security: Only owner or admin can view
    if (trade.userId.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ msg: "Unauthorized access" });
    }

    res.json(trade);
  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
};

// const User = require("../models/User");
// const Trade = require("../models/Trade");

// exports.executeTrade = async (req, res) => {
//   const { symbol, quantity, price, type } = req.body;
//   const userId = req.user.id; // From your auth middleware

//   try {
//     const user = await User.findById(userId);
//     const qty = parseFloat(quantity);
//     const cost = qty * price;

//     if (type === "BUY") {
//       if (user.balance < cost)
//         return res.status(400).json({ msg: "Insufficient funds" });
//       user.balance -= cost;
//       user.portfolio.set(symbol, (user.portfolio.get(symbol) || 0) + qty);
//     } else {
//       const owned = user.portfolio.get(symbol) || 0;
//       if (owned < qty)
//         return res.status(400).json({ msg: "Not enough assets" });
//       user.balance += cost;
//       user.portfolio.set(symbol, owned - qty);
//     }

//     await user.save();

//     // Create Trade Record for Admin
//     await Trade.create({
//       userId,
//       username: user.username,
//       symbol,
//       type,
//       quantity: qty,
//       price,
//       total: cost,
//     });

//     res.json({ balance: user.balance, portfolio: user.portfolio });
//   } catch (err) {
//     res.status(500).send("Server Error");
//   }
// };
