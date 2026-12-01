const express = require("express");
const pool = require("../db");
const authenticateToken = require("../middleware/authMiddleware");

const router = express.Router();

// Get all tasks for logged-in user
router.get("/", authenticateToken, async (req, res) => {
  try {
    const [tasks] = await pool.query(
      "SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC",
      [req.user.id],
    );

    res.json(tasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
});

// Add a task
router.post("/", authenticateToken, async (req, res) => {
  try {
    const { title, description, priority } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Task title is required" });
    }

    const [result] = await pool.query(
      "INSERT INTO tasks (user_id, title, description, priority) VALUES (?, ?, ?, ?)",
      [req.user.id, title.trim(), description || "", priority || "med"],
    );

    res.status(201).json({
      message: "Task created",
      id: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create task" });
  }
});

// Update task
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const { title, description, priority, completed } = req.body;

    const [result] = await pool.query(
      `UPDATE tasks
       SET title = ?, description = ?, priority = ?, completed = ?
       WHERE id = ? AND user_id = ?`,
      [
        title,
        description || "",
        priority || "med",
        completed ? 1 : 0,
        req.params.id,
        req.user.id,
      ],
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.json({ message: "Task updated" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to update task" });
  }
});

// Delete task
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM tasks WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id],
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: "Task not found" });
    }

    res.json({ message: "Task deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete task" });
  }
});

module.exports = router;
