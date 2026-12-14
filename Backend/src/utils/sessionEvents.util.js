import jwt from "jsonwebtoken";
import jwtConfig from "../config/jwt.config.js";
import User from "../modules/auth/models/user.model.js";

const clientsByUserId = new Map();

const extractStreamToken = (req) => {
  if (typeof req.query?.token === "string" && req.query.token.trim()) {
    return req.query.token.trim();
  }
  if (req.cookies?.accessToken) {
    return req.cookies.accessToken;
  }
  const authHeader = req.headers?.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const addClient = (userId, res) => {
  const key = String(userId);
  if (!clientsByUserId.has(key)) {
    clientsByUserId.set(key, new Set());
  }
  clientsByUserId.get(key).add(res);
};

const removeClient = (userId, res) => {
  const key = String(userId);
  const set = clientsByUserId.get(key);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    clientsByUserId.delete(key);
  }
};

/**
 * Push a real-time session-revoked event to all open SSE streams for a user.
 */
export const emitSessionRevoked = (userId, reason = "PASSWORD_CHANGED") => {
  if (!userId) return;
  const key = String(userId);
  const clients = clientsByUserId.get(key);
  if (!clients || clients.size === 0) return;

  const payload = `event: session-revoked\ndata: ${JSON.stringify({ reason })}\n\n`;
  for (const res of Array.from(clients)) {
    try {
      res.write(payload);
      res.end();
    } catch {
      // Ignore closed sockets
    }
    clients.delete(res);
  }
  if (clients.size === 0) {
    clientsByUserId.delete(key);
  }
};

/**
 * SSE endpoint for authenticated tabs to receive real-time session revocation.
 */
export const subscribeSessionEventsController = async (req, res) => {
  const token = extractStreamToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, jwtConfig.secret);
  } catch {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }

  if (!decoded || typeof decoded.id !== "string" || !decoded.id) {
    return res.status(401).json({ success: false, message: "Invalid token" });
  }

  const user = await User.findById(decoded.id).select("_id isActive passwordChangedAt").lean();
  if (!user || !user.isActive) {
    return res.status(401).json({ success: false, message: "Account unavailable" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  if (user.passwordChangedAt && decoded.iat) {
    const changedAtSec = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
    if (decoded.iat < changedAtSec) {
      res.write(`event: session-revoked\ndata: ${JSON.stringify({ reason: "PASSWORD_CHANGED" })}\n\n`);
      return res.end();
    }
  }

  const userId = String(user._id);
  addClient(userId, res);
  res.write(": connected\n\n");

  const heartbeat = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(heartbeat);
      removeClient(userId, res);
    }
  }, 25000);
  heartbeat.unref?.();

  req.on("close", () => {
    clearInterval(heartbeat);
    removeClient(userId, res);
  });
};
