const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const axios = require("axios");
const adminConfig = require("../config/admin");
const sendEmail = require("../utils/sendEmail");

// Logs & Notifications
const { saveLog } = require("./logController");
const { createNotification } = require("./notificationController");

// =========================
// Helper: Get Client IP
// =========================
const getClientIp = (req) =>
  req.headers["x-forwarded-for"]?.split(",")[0] || req.ip;

// =========================
// REGISTER
// =========================
exports.register = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ msg: "All fields are required" });

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ msg: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const verificationToken = crypto.randomBytes(20).toString("hex");
    const hashedToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    const user = await User.create({
      email,
      password: hashedPassword,
      emailVerified: false,
      verificationToken: hashedToken,
      verificationTokenExpire: Date.now() + 24 * 60 * 60 * 1000,
    });

    const verifyURL = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;

    await sendEmail({
      to: user.email,
      subject: "Verify your email",
      text: `
        <h2>Email Verification</h2>
        <p>Please click the link below to verify your email:</p>
        <a href="${verifyURL}">${verifyURL}</a>
      `,
    });

    await saveLog(
      user._id,
      `User registered. Verification email sent.`,
      "user",
      user._id,
      req
    );
    await createNotification(
      "NEW_USER_REGISTERED",
      `New user registered: ${user.email}`,
      user._id
    );

    res
      .status(201)
      .json({ msg: "Registration successful. Please verify your email." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Registration failed" });
  }
};

// =========================
// LOGIN
// =========================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const clientIp = getClientIp(req);

    if (!email || !password)
      return res.status(400).json({ msg: "All fields required" });

    // 🔐 STATIC ADMIN LOGIN
    if (email === adminConfig.email && password === adminConfig.password) {
      const token = jwt.sign(
        { id: "ADMIN", role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );
      await saveLog(
        "ADMIN",
        `Static admin login from IP ${clientIp}`,
        "admin",
        null,
        req
      );
      return res.json({ token, role: "admin" });
    }

    // 👤 USER LOGIN
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      await saveLog(
        null,
        `Failed login (not found): ${email}`,
        "security",
        null,
        req
      );
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    if (!user.emailVerified)
      return res
        .status(403)
        .json({ msg: "Please verify your email before logging in" });

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      await saveLog(
        user._id,
        `Failed login (wrong password): ${email}`,
        "security",
        user._id,
        req
      );
      return res.status(400).json({ msg: "Invalid credentials" });
    }

    const role = user.isAdmin ? "admin" : "user";
    const token = jwt.sign({ id: user._id, role }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    await saveLog(user._id, `Login successful as ${role}`, role, user._id, req);

    res.json({ token, role, username: user.email });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Login failed" });
  }
};

// =========================
// 🌐 GOOGLE LOGIN
// =========================
exports.googleLogin = async (req, res) => {
  const { access_token } = req.body;
  try {
    const googleRes = await axios.get(
      `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${access_token}`
    );
    const { email, email_verified } = googleRes.data;

    if (!email_verified)
      return res.status(400).json({ msg: "Google account not verified" });

    let user = await User.findOne({ email });

    if (!user) {
      const generatedPassword = crypto.randomBytes(16).toString("hex");
      const hashedPassword = await bcrypt.hash(generatedPassword, 10);
      user = await User.create({
        email,
        password: hashedPassword,
        emailVerified: true,
        isAdmin: false,
      });
      await createNotification(
        "NEW_USER_REGISTERED",
        `New Google user: ${email}`,
        user._id
      );
    }

    const role = user.isAdmin ? "admin" : "user";
    const token = jwt.sign({ id: user._id, role }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    await saveLog(
      user._id,
      `Google Login successful as ${role}`,
      role,
      user._id,
      req
    );
    res.json({ token, role, username: email });
  } catch (err) {
    res.status(500).json({ msg: "Google Authentication failed" });
  }
};

// =========================
// FORGOT PASSWORD
// =========================
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user)
      return res.json({ msg: "If the email exists, a reset link was sent" });

    const resetToken = crypto.randomBytes(20).toString("hex");
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetPasswordExpire = Date.now() + 60 * 60 * 1000;

    await user.save({ validateBeforeSave: false });

    const resetURL = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    await sendEmail({
      to: user.email,
      subject: "Password Reset",
      text: `<h2>Password Reset</h2><a href="${resetURL}">${resetURL}</a>`,
    });

    await saveLog(user._id, "Password reset requested", "user", user._id, req);
    res.json({ msg: "Password reset link sent" });
  } catch (err) {
    res.status(500).json({ msg: "Password reset failed" });
  }
};

// =========================
// RESET PASSWORD
// =========================
exports.resetPassword = async (req, res) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.resetToken)
      .digest("hex");
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select("+password");

    if (!user) return res.status(400).json({ msg: "Invalid or expired token" });

    user.password = await bcrypt.hash(req.body.newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    await saveLog(user._id, "Password reset successful", "user", user._id, req);
    res.json({ msg: "Password reset successful" });
  } catch (err) {
    res.status(500).json({ msg: "Reset failed" });
  }
};

// =========================
// VERIFY EMAIL
// =========================
exports.verifyEmail = async (req, res) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.verificationToken)
      .digest("hex");
    const user = await User.findOne({
      verificationToken: hashedToken,
      verificationTokenExpire: { $gt: Date.now() },
    });

    if (!user) return res.status(400).json({ msg: "Invalid or expired link" });

    user.emailVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpire = undefined;
    await user.save({ validateBeforeSave: false });

    await saveLog(
      user._id,
      "Email verified successfully",
      "user",
      user._id,
      req
    );
    res.json({ msg: "Email verified successfully" });
  } catch (err) {
    res.status(500).json({ msg: "Verification failed" });
  }
};
