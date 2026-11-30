const jwt = require("jsonwebtoken");
function attachSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));
      const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.userId = payload.sub;
      next();
    } catch { next(new Error("Invalid socket token")); }
  });
  io.on("connection", socket => {
    socket.join(socket.userId);
    socket.emit("connected", { message: "Live updates connected" });
  });
}
module.exports = { attachSocket };
