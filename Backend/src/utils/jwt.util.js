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

// Verify Token

export const verifyToken = (token) => {
  return jwt.verify(token, jwtConfig.secret);
};
