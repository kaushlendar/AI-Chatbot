
const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  updatePreferences,
  getPreferences
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

// Register API
router.post("/register", registerUser);

// Login API
router.post("/login", loginUser);

// Update Preferences API
router.put("/preferences", protect, updatePreferences);

router.get("/preferences", protect, getPreferences);

// Protected Profile API
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "User authenticated successfully",
    userId: req.user
  });
});

module.exports = router;
