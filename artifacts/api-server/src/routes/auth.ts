import { Router } from "express";
import type { Request, Response } from "express";
import { User } from "../models/User.js";
import type { AuthRequest } from "../middleware/auth.js";
import { authenticate } from "../middleware/auth.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";
import { generateOtp, storeOtp, verifyOtp } from "../utils/otp.js";

const router = Router();

router.post("/register", async (req: Request, res: Response): Promise<void> => {
  const { name, email, phone, password, confirmPassword } = req.body;

  if (!name || !email || !phone || !password) {
    res.status(400).json({ message: "All fields are required" });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ message: "Password must be at least 8 characters" });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ message: "Passwords do not match" });
    return;
  }

  const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone }] });
  if (existing) {
    res.status(409).json({ message: "Email or phone already registered" });
    return;
  }

  const user = new User({ name, email, phone, password, role: "PATIENT" });
  await user.save();

  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  user.refreshToken = refreshToken;
  await user.save();

  res.status(201).json({
    accessToken,
    refreshToken,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage,
    },
  });
});

router.post("/login", async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ message: "Email and password are required" });
    return;
  }

  const user = await User.findOne({ email: email.toLowerCase(), deletedAt: null });
  if (!user || !(await user.comparePassword(password))) {
    res.status(401).json({ message: "Invalid email or password" });
    return;
  }
  if (!user.isActive) {
    res.status(403).json({ message: "Account is disabled. Contact support." });
    return;
  }

  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  user.refreshToken = refreshToken;
  await user.save();

  res.json({
    accessToken,
    refreshToken,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage,
    },
  });
});

router.post("/refresh", async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    res.status(400).json({ message: "Refresh token required" });
    return;
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    res.status(401).json({ message: "Invalid refresh token" });
    return;
  }

  const user = await User.findOne({ _id: payload.userId, refreshToken, deletedAt: null });
  if (!user) {
    res.status(401).json({ message: "Refresh token invalid or revoked" });
    return;
  }

  const newPayload = { userId: user._id.toString(), role: user.role };
  const accessToken = generateAccessToken(newPayload);
  const newRefreshToken = generateRefreshToken(newPayload);
  user.refreshToken = newRefreshToken;
  await user.save();

  res.json({ accessToken, refreshToken: newRefreshToken });
});

router.post("/logout", authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  await User.findByIdAndUpdate(req.user?.userId, { $unset: { refreshToken: 1 } });
  res.json({ message: "Logged out successfully" });
});

router.post("/forgot-password", async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ message: "Email is required" });
    return;
  }

  const user = await User.findOne({ email: email.toLowerCase(), deletedAt: null });
  if (!user) {
    // Don't reveal whether email exists
    res.json({ message: "If this email exists, an OTP has been sent", otp: null });
    return;
  }

  const otp = generateOtp();
  storeOtp(email, otp);

  // In production: send via email. For development, return in response.
  res.json({ message: "OTP sent to your email", otp });
});

router.post("/verify-otp", async (req: Request, res: Response): Promise<void> => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    res.status(400).json({ message: "Email and OTP are required" });
    return;
  }

  const valid = verifyOtp(email, otp);
  if (!valid) {
    res.status(400).json({ message: "Invalid or expired OTP" });
    return;
  }

  // Store a short-lived "verified" state so reset-password can proceed
  storeOtp(`verified:${email}`, "ok");
  res.json({ message: "OTP verified successfully" });
});

router.post("/reset-password", async (req: Request, res: Response): Promise<void> => {
  const { email, password, confirmPassword } = req.body;
  if (!email || !password) {
    res.status(400).json({ message: "Email and password are required" });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ message: "Passwords do not match" });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ message: "Password must be at least 8 characters" });
    return;
  }

  const isVerified = verifyOtp(`verified:${email}`, "ok");
  if (!isVerified) {
    res.status(400).json({ message: "OTP verification required before resetting password" });
    return;
  }

  const user = await User.findOne({ email: email.toLowerCase(), deletedAt: null });
  if (!user) {
    res.status(404).json({ message: "User not found" });
    return;
  }

  user.password = password;
  user.refreshToken = undefined;
  await user.save();

  res.json({ message: "Password reset successfully" });
});

export default router;
