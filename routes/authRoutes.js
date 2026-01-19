// backend/routes/authRoutes.js
const express = require("express");
const router = express.Router();

// 🛑 Import controller functions
const {
  register,
  login,
  googleLogin,
  forgotPassword,
  resetPassword,
  verifyEmail,
} = require("../controllers/authController");

// 🛡️ Auth Middleware (For protected routes if you add any later)
const authMiddleware = require("../middleware/authMiddleware");

// =========================
// PUBLIC AUTH ROUTES
// =========================

router.post("/register", register);
router.post("/login", login);
router.post("/google", googleLogin);

// =========================
// PASSWORD & EMAIL RECOVERY
// =========================

// Step 1: Request reset link
router.post("/forgot-password", forgotPassword);

// Step 2: Handle new password submission
router.post("/reset-password/:resetToken", resetPassword);

// Step 3: Handle email verification
router.get("/verify-email/:verificationToken", verifyEmail);

module.exports = router;
