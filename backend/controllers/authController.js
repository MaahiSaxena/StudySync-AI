const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

const registerUser = async (req, res) => {
  try {
    const { name, email, password, branch, semester } = req.body;

    // Check whether all required fields are provided
    if (!name || !email || !password || !branch || !semester) {
      return res.status(400).json({
        message: "Please provide all required fields"
      });
    }

    // Check whether the email is already registered
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User with this email already exists"
      });
    }

    // Hash the password before storing it
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the new user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      branch,
      semester
    });

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        branch: user.branch,
        semester: user.semester
      }
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      message: "Server error during registration"
    });
  }
};
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password"
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      {
        userId: user._id
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d"
      }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        branch: user.branch,
        semester: user.semester
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      message: "Server error during login"
    });
  }
};
const updateProfile = async (req, res) => {
  try {
    const { name, branch, semester } = req.body;

    if (name === undefined && branch === undefined && semester === undefined) {
      return res.status(400).json({
        message: "Provide at least one field to update"
      });
    }

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "Name must be a non-empty string"
        });
      }
      updates.name = name.trim();
    }

    if (branch !== undefined) {
      if (typeof branch !== "string" || !branch.trim()) {
        return res.status(400).json({
          message: "Branch must be a non-empty string"
        });
      }
      updates.branch = branch.trim();
    }

    if (semester !== undefined) {
      const parsedSemester = Number(semester);

      if (!Number.isInteger(parsedSemester) || parsedSemester < 1 || parsedSemester > 10) {
        return res.status(400).json({
          message: "Semester must be an integer between 1 and 10"
        });
      }

      updates.semester = parsedSemester;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user
    });
  } catch (error) {
    console.error("Profile update error:", error.message);

    return res.status(500).json({
      message: "Server error while updating profile"
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  updateProfile
};