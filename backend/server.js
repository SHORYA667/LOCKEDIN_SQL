require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pool = require("./db");
const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "LockedIn API is running 🚀",
  });
});

app.get("/api/db-test", async (req, res) => {
  try {
    const [result] = await pool.query("SELECT VERSION() AS version");

    res.json({
      message: "MySQL connected successfully!",
      version: result[0].version,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

const PORT = process.env.PORT || 5055;

app.listen(PORT, () => {
  console.log(`LockedIn backend running on http://localhost:${PORT}`);
});
