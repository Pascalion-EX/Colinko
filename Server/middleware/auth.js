import mongoose from "mongoose";
import { verifyAccessToken } from "../config/authToken.js";
import UserModel from "../models/UserModel.js";

function unauthorized(res) {
  return res.set("WWW-Authenticate", "Bearer").status(401).json({
    success: false,
    message: "A valid access token is required.",
  });
}

export async function authenticate(req, res, next) {
  const token = req.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (!token) {
    return unauthorized(res);
  }

  const claims = verifyAccessToken(token);
  if (!Number.isFinite(claims?.exp) || !mongoose.isObjectIdOrHexString(claims?.sub)) {
    return unauthorized(res);
  }

  const user = await UserModel.findById(claims.sub)
    .select("name email role isAccountVerified isMember");

  if (!user) {
    return unauthorized(res);
  }

  req.user = user;
  req.userId = user._id;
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
