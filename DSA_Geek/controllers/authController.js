const jwt = require("jsonwebtoken");
const User = require("../models/User");

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });

const buildAuthResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  points: user.points
});

const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Name, email, and password are required." });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.status(409).json({ success: false, message: "Email is already registered." });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: "user"
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: "Signup successful.",
      token,
      user: buildAuthResponse(user)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Signup failed.", error: error.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid credentials." });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: buildAuthResponse(user)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Login failed.", error: error.message });
  }
};

const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase(), role: "admin" }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid admin credentials." });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: "Admin login successful.",
      token,
      user: buildAuthResponse(user)
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Admin login failed.", error: error.message });
  }
};

const getCurrentUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: buildAuthResponse(req.user)
  });
};

module.exports = {
  signup,
  login,
  adminLogin,
  getCurrentUser
};
