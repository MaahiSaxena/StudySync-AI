
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");

const registerUser = async (req, res) => {
  try {
    let { name, email, password, branch, semester } = req.body;

    // Validate required fields
    if (!name || !email || !password || !branch || semester === undefined || semester === null) {
      return res.status(400).json({
        message: "Please provide all required fields"
      });
    }

    // Validate field types
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof branch !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid field types"
      });
    }

    // Normalize input
    name = name.trim();
    email = email.trim().toLowerCase();
    branch = branch.trim();

    if (!name || !branch) {
      return res.status(400).json({
        message: "Name and branch cannot be empty"
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email address"
      });
    }

    // Validate password
    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long"
      });
    }

    // Validate semester
    semester = Number(semester);

    if (!Number.isInteger(semester) || semester < 1 || semester > 10) {
      return res.status(400).json({
        message: "Semester must be an integer between 1 and 10"
      });
    }

    // Check duplicate email
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User with this email already exists"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      branch,
      semester
    });

    return res.status(201).json({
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
    // Handle duplicate email race condition
    if (error.code === 11000) {
      return res.status(400).json({
        message: "User with this email already exists"
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      message: "Server error during registration"
    });
  }
};


const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Please provide valid email and password"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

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

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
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

    return res.status(500).json({
      message: "Server error during login"
    });
  }
};


const updateProfile = async (req, res) => {
  try {
    const { name, branch, semester } = req.body;

    if (
      name === undefined &&
      branch === undefined &&
      semester === undefined
    ) {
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

      if (
        !Number.isInteger(parsedSemester) ||
        parsedSemester < 1 ||
        parsedSemester > 10
      ) {
        return res.status(400).json({
          message: "Semester must be an integer between 1 and 10"
        });
      }

      updates.semester = parsedSemester;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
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
