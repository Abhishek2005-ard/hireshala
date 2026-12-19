import env from "./env.config.js";

// console.log("JWT SECRET:", env.JWT_SECRET);
// console.log("ACCESS EXPIRY:", env.JWT_ACCESS_EXPIRY);
// console.log("REFRESH EXPIRY:", env.JWT_REFRESH_EXPIRY);

const jwtConfig = {
  secret: env.JWT_SECRET,

  accessTokenExpiry: env.JWT_ACCESS_EXPIRY || "15m",

  refreshTokenExpiry: env.JWT_REFRESH_EXPIRY || "7d",
};

export default jwtConfig;