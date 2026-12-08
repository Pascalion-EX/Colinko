import bcrypt from "bcryptjs";
import { signAccessToken, signEmailVerificationToken } from "../config/authToken.js";
import UserModel from "../models/UserModel.js";
import { sendAccountVerificationCode } from "./emailVerificationController.js";

const emailCollation = { locale: "en", strength: 2 };
const passwordRounds = 12;

function readEmail(value) {
  const email = typeof value === "string" ? value.trim() : "";
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) ? email : null;
}

function userData(user) {
  return {
    name: user.name,
    email: user.email,
    isAccountVerified: user.isAccountVerified,
    role: user.role,
    isMember: user.isMember,
  };
}

function emailUnavailable(res) {
  return res.status(409).json({ success: false, message: "That email is already registered." });
}

async function findUserForLogin(email) {
  const exactMatch = await UserModel.findOne({ email }).select("+password");
  if (exactMatch) {
    return exactMatch;
  }

  const matches = await UserModel.find({ email })
    .collation(emailCollation)
    .select("+password")
    .limit(2);

  return matches.length === 1 ? matches[0] : null;
}

export async function registerUser(req, res) {
  const { name, email: rawEmail, password } = req.body ?? {};
  const email = readEmail(rawEmail)?.toLowerCase();

  if (typeof name !== "string" || !name.trim() || !email) {
    return res.status(400).json({ success: false, message: "A name and valid email are required." });
  }

  if (typeof password !== "string" || bcrypt.truncates(password) || [...password].length < 12) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 12 characters and at most 72 UTF-8 bytes.",
    });
  }

  if (await UserModel.exists({ email }).collation(emailCollation)) {
    return emailUnavailable(res);
  }

  const user = new UserModel({
    name: name.trim(),
    email,
    password: await bcrypt.hash(password, passwordRounds),
  });
  const verificationToken = signEmailVerificationToken(user._id);

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      return emailUnavailable(res);
    }

    throw error;
  }

  const delivery = await sendAccountVerificationCode(user._id);
  return res.status(201).json({
    success: true,
    verificationToken,
    codeSent: delivery === "sent",
    userData: userData(user),
  });
}

export async function loginUser(req, res) {
  const { email: rawEmail, password } = req.body ?? {};
  const email = readEmail(rawEmail);

  if (!email || typeof password !== "string" || !password || bcrypt.truncates(password)) {
    return res.status(400).json({ success: false, message: "A valid email and password are required." });
  }

  const user = await findUserForLogin(email);
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: "Invalid email or password." });
  }

  if (user.isAccountVerified !== true) {
    return res.status(403).json({
      success: false,
      code: "EMAIL_VERIFICATION_REQUIRED",
      message: "Verify your email address first.",
      email: user.email,
      verificationToken: signEmailVerificationToken(user._id),
    });
  }

  const token = signAccessToken(user._id);
  return res.json({ success: true, token, userData: userData(user) });
}

export function getUserData(req, res) {
  return res.json({ success: true, userData: userData(req.user) });
}

export async function updateUserName(req, res) {
  const { name } = req.body ?? {};
  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ success: false, message: "Name must be a non-empty string." });
  }

  const user = await UserModel.findByIdAndUpdate(
    req.userId,
    { $set: { name: name.trim() } },
    { returnDocument: "after", runValidators: true },
  ).select("name");

  if (!user) {
    return res.status(404).json({ success: false, message: "User was not found." });
  }

  return res.json({
    success: true,
    message: "Name updated successfully.",
    userData: { name: user.name },
  });
}
