const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const cors = require("cors");

dotenv.config();
connectDB();

const app = express();

app.use(express.json());

const corsOptions = {
  origin: process.env.FRONTEND_URL,
  credentials: true,
};
app.use(cors(corsOptions));

// 🔍 DEBUGGING MIDDLEWARE: Add this right here!
app.use((req, res, next) => {
  const token = req.headers.authorization;
  console.log(
    `➡️  [${req.method}] ${req.url} | Token: ${
      token ? token.substring(0, 20) + "..." : "NONE"
    }`
  );
  next();
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
// app.use("/api/market", require("./routes/marketRoutes"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
