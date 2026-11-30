const jwt = require("jsonwebtoken");

function createAccessToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: `${process.env.ACCESS_TOKEN_MINUTES || 15}m`
  });
}
function createRefreshToken(user) {
  return jwt.sign({ sub: user._id.toString(), tokenVersion: user.tokenVersion }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: `${process.env.REFRESH_TOKEN_DAYS || 7}d`
  });
}
module.exports = { createAccessToken, createRefreshToken };
