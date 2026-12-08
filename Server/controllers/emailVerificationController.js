import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { getJwtSecret, signAccessToken } from "../config/authToken.js";
import { sendMail } from "../config/mailer.js";
import UserModel from "../models/UserModel.js";

const codeLifetime = 10 * 60_000;
const resendCooldown = 60_000;
const maxAttempts = 5;

function hashCode(userId, sentAt, code) {
  return createHmac("sha256", getJwtSecret())
    .update(`colinko:verify-email:${userId}:${sentAt}:${code}`)
    .digest("hex");
}

export async function sendAccountVerificationCode(userId) {
  const now = Date.now();
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const user = await UserModel.findOneAndUpdate(
    {
      _id: userId,
      isAccountVerified: { $ne: true },
      $or: [
        { VerifyOtpSentAt: { $lte: now - resendCooldown } },
        { VerifyOtpSentAt: { $exists: false } },
      ],
    },
    {
      $set: {
        VerifyOtp: hashCode(userId, now, code),
        VerifyOtpExpireAt: now + codeLifetime,
        VerifyOtpSentAt: now,
        VerifyOtpAttempts: 0,
      },
    },
  ).select("email");

  if (!user) {
    return "unavailable";
  }

  try {
    await sendMail({
      to: { address: user.email },
      subject: "Verify your Colinko email address",
      text: `Your Colinko verification code is ${code}.\n\nEnter it on Colinko within 10 minutes. If you didn't request this code, you can ignore this email.`,
    });
    return "sent";
  } catch (error) {
    console.error("Verification email failed", error.name);
    return "failed";
  }
}

export async function resendEmailVerification(req, res) {
  const userId = req.verificationUserId;
  const delivery = await sendAccountVerificationCode(userId);

  if (delivery === "sent") {
    return res.json({ success: true, message: "New code sent. Use the latest email." });
  }

  if (delivery === "failed") {
    return res.set("Retry-After", String(resendCooldown / 1000)).status(503).json({
      success: false,
      message: "We couldn't send a code. Wait a minute and try again.",
    });
  }

  const user = await UserModel.findOne({ _id: userId, isAccountVerified: { $ne: true } })
    .select("VerifyOtpSentAt");
  if (!user) {
    return res.status(409).json({ success: false, message: "Sign in again to continue." });
  }

  const retryAfter = Math.max(1, Math.ceil((user.VerifyOtpSentAt + resendCooldown - Date.now()) / 1000));
  return res.set("Retry-After", String(retryAfter)).status(429).json({
    success: false,
    message: "Wait a minute between code requests.",
  });
}

function invalidCode(res) {
  return res.status(400).json({
    success: false,
    message: "That code is incorrect, expired, or out of attempts. Try again or request a new code.",
  });
}

export async function verifyEmail(req, res) {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!/^\d{6}$/u.test(code)) {
    return res.status(400).json({ success: false, message: "Enter the six-digit code." });
  }

  const activeCode = {
    _id: req.verificationUserId,
    isAccountVerified: { $ne: true },
    VerifyOtpExpireAt: { $gt: Date.now() },
    VerifyOtpAttempts: { $lt: maxAttempts },
  };
  const user = await UserModel.findOne(activeCode).select("VerifyOtpSentAt +VerifyOtp");
  if (!user?.VerifyOtp) {
    return invalidCode(res);
  }

  const expected = Buffer.from(user.VerifyOtp, "hex");
  const actual = Buffer.from(hashCode(user._id, user.VerifyOtpSentAt, code), "hex");
  const issuedCode = {
    ...activeCode,
    VerifyOtp: user.VerifyOtp,
    VerifyOtpSentAt: user.VerifyOtpSentAt,
    VerifyOtpExpireAt: { $gt: Date.now() },
  };

  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    await UserModel.updateOne(issuedCode, { $inc: { VerifyOtpAttempts: 1 } });
    return invalidCode(res);
  }

  const result = await UserModel.updateOne(issuedCode, {
    $set: { isAccountVerified: true },
    $unset: { VerifyOtp: 1, VerifyOtpExpireAt: 1, VerifyOtpSentAt: 1, VerifyOtpAttempts: 1 },
  });
  if (!result.modifiedCount) {
    return invalidCode(res);
  }

  return res.json({ success: true, token: signAccessToken(user._id) });
}
