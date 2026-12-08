import mongoose from "mongoose";
import { verifyAccessToken, verifyEmailVerificationToken } from "../config/authToken.js";
import UserModel from "../models/UserModel.js";

function unauthorized(res) {
  return res.set("WWW-Authenticate", "Bearer").status(401).json({
    success: false,
    message: "A valid access token is required.",
  });
}

function tokenSubject(req, verifyToken) {
  const token = req.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const claims = token && verifyToken(token);
  return Number.isFinite(claims?.exp) && mongoose.isObjectIdOrHexString(claims?.sub)
    ? claims.sub
    : null;
}

export async function authenticate(req, res, next) {
  const userId = tokenSubject(req, verifyAccessToken);
  if (!userId) {
    return unauthorized(res);
  }

  const user = await UserModel.findById(userId)
    .select("name email role isAccountVerified isMember");

  if (!user) {
    return unauthorized(res);
  }

  if (user.isAccountVerified !== true) {
    return res.status(403).json({ success: false, message: "Verify your email address first." });
  }

  req.user = user;
  req.userId = user._id;
  next();
}

export function authenticateEmailVerification(req, res, next) {
  const userId = tokenSubject(req, verifyEmailVerificationToken);
  if (!userId) {
    return unauthorized(res);
  }

  req.verificationUserId = userId;
  next();
}

export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return unauthorized(res);
    }

    const { role } = req.user;
    if (!Array.isArray(role) || !allowedRoles.some((allowedRole) => role.includes(allowedRole))) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    next();
  };
}
