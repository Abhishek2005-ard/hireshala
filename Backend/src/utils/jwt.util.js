import jwt from "jsonwebtoken";
import jwtConfig from "../config/jwt.config.js";

// Generate Access Token

export const generateAccessToken = (user, sessionId) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      sessionId: sessionId,
    },
    jwtConfig.secret,{
      expiresIn: jwtConfig.accessTokenExpiry,
    },
  );
};

// Generate Refresh Token

export const generateRefreshToken = (user, sessionId) => {
  return jwt.sign(
    {
      id: user._id,
      sessionId: sessionId,
    },

    jwtConfig.secret,

    {
      expiresIn: jwtConfig.refreshTokenExpiry,
    },
  );
};

// Verify Token (supports zero-downtime secret rotation via JWT_VERIFY_SECRETS)

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, jwtConfig.secret);
  } catch (primaryErr) {
    const fallbacks = Array.isArray(jwtConfig.verifySecrets) ? jwtConfig.verifySecrets : [];
    const shouldTryFallback =
      fallbacks.length > 0 &&
      primaryErr?.name === "JsonWebTokenError" &&
      primaryErr?.message === "invalid signature";

    if (!shouldTryFallback) {
      throw primaryErr;
    }

    for (const fallbackSecret of fallbacks) {
      if (!fallbackSecret || fallbackSecret === jwtConfig.secret) continue;
      try {
        return jwt.verify(token, fallbackSecret);
      } catch (fallbackErr) {
        if (
          fallbackErr?.name !== "JsonWebTokenError" ||
          fallbackErr?.message !== "invalid signature"
        ) {
          throw fallbackErr;
        }
      }
    }

    throw primaryErr;
  }
};
