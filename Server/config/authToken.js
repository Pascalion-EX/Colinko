import jwt from "jsonwebtoken";

const algorithm = "HS256";
const issuer = "colinko";
const accessAudience = "colinko-api";
const emailVerificationAudience = "colinko-email-verification";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes.");
  }

  return secret;
}

function signToken(userId, audience) {
  return jwt.sign({}, getJwtSecret(), {
    algorithm,
    issuer,
    audience,
    subject: userId.toString(),
    expiresIn: "1h",
  });
}

function verifyToken(token, audience) {
  const secret = getJwtSecret();

  try {
    return jwt.verify(token, secret, { algorithms: [algorithm], issuer, audience });
  } catch {
    return null;
  }
}

export function signAccessToken(userId) {
  return signToken(userId, accessAudience);
}

export function verifyAccessToken(token) {
  return verifyToken(token, accessAudience);
}

export function signEmailVerificationToken(userId) {
  return signToken(userId, emailVerificationAudience);
}

export function verifyEmailVerificationToken(token) {
  return verifyToken(token, emailVerificationAudience);
}
