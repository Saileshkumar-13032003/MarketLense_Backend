const User = require("../models/User");
const { saveLog } = require("./logController");
const { createNotification } = require("./notificationController"); // 🎯 CRITICAL: Import the notification creator

// GET ALL USERS (No log needed)
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error retrieving users" });
  }
};

// BLOCK USER
exports.blockUser = async (req, res) => {
  const userIdToBlock = req.params.id;
  try {
    const user = await User.findByIdAndUpdate(
      userIdToBlock,
      { blocked: true },
      { new: true }
    ); // 1. LOGGING (Activity Log)

    const logMessage = `User account blocked: ${user.email}`;
    await saveLog(req.user.id, logMessage, "admin", userIdToBlock, req);

    // 2. 🎯 NOTIFICATION
    await createNotification(
      "USER_BLOCKED",
      `ADMIN ACTION: ${logMessage}`,
      userIdToBlock
    );

    res.json({ msg: "User blocked" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to block user." });
  }
};

// UNBLOCK USER
exports.unblockUser = async (req, res) => {
  const userIdToUnblock = req.params.id;
  try {
    const user = await User.findByIdAndUpdate(
      userIdToUnblock,
      { blocked: false },
      { new: true }
    ); // 1. LOGGING (Activity Log)

    const logMessage = `User account unblocked: ${user.email}`;
    await saveLog(req.user.id, logMessage, "admin", userIdToUnblock, req);

    // 2. 🎯 NOTIFICATION
    await createNotification(
      "USER_UNBLOCKED",
      `ADMIN ACTION: ${logMessage}`,
      userIdToUnblock
    );

    res.json({ msg: "User unblocked" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to unblock user." });
  }
};

// VERIFY USER
exports.verifyUser = async (req, res) => {
  const userIdToVerify = req.params.id;
  try {
    const user = await User.findByIdAndUpdate(
      userIdToVerify,
      { emailVerified: true },
      { new: true }
    ); // 1. LOGGING (Activity Log)

    const logMessage = `User email verified manually: ${user.email}`;
    await saveLog(req.user.id, logMessage, "admin", userIdToVerify, req);

    // 2. 🎯 NOTIFICATION
    await createNotification(
      "USER_VERIFIED",
      `ADMIN ACTION: ${logMessage}`,
      userIdToVerify
    );

    res.json({ msg: "User verified" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to verify user." });
  }
};

// MAKE ADMIN
exports.makeAdmin = async (req, res) => {
  const userIdToPromote = req.params.id;
  try {
    const user = await User.findByIdAndUpdate(
      userIdToPromote,
      { isAdmin: true },
      { new: true }
    ); // 1. LOGGING (Activity Log)

    const logMessage = `User promoted to ADMIN role: ${user.email}`;
    await saveLog(req.user.id, logMessage, "admin", userIdToPromote, req);

    // 2. 🎯 NOTIFICATION
    await createNotification(
      "USER_PROMOTED",
      `ADMIN ACTION: ${logMessage}`,
      userIdToPromote
    );

    res.json({ msg: "User promoted to admin" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to make admin." });
  }
};

// DELETE USER
exports.deleteUser = async (req, res) => {
  const userIdToDelete = req.params.id;
  try {
    const user = await User.findById(userIdToDelete);

    await User.findByIdAndDelete(userIdToDelete); // 1. LOGGING (Activity Log)

    const logMessage = `User account permanently deleted: ${
      user ? user.email : userIdToDelete
    }`;
    await saveLog(req.user.id, logMessage, "admin", userIdToDelete, req);

    // 2. 🎯 NOTIFICATION
    await createNotification(
      "USER_DELETED",
      `ADMIN ACTION: ${logMessage}`,
      userIdToDelete
    );

    res.json({ msg: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Failed to delete user." });
  }
};
