import jwt from "jsonwebtoken";

const algorithm = "HS256";
const issuer = "colinko";
const audience = "colinko-api";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes.");
  }

  return secret;
}

export function signAccessToken(userId) {
  return jwt.sign({}, getJwtSecret(), {
    algorithm,
    issuer,
    audience,
    subject: userId.toString(),
    expiresIn: "1h",
  });
}

export function verifyAccessToken(token) {
  const secret = getJwtSecret();

  try {
    return jwt.verify(token, secret, { algorithms: [algorithm], issuer, audience });
  } catch {
    return null;
  }
}
