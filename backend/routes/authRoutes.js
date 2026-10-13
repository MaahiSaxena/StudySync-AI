const express = require("express");
const {
  registerUser,
  loginUser,
  updateProfile
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);

router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    message: "Profile retrieved successfully",
    user: req.user
  });
});

router.put("/profile", protect, updateProfile);

module.exports = router;