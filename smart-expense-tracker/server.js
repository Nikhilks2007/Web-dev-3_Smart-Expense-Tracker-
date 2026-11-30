require("dotenv").config();
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const app = require("./src/app");
const { attachSocket } = require("./src/sockets");

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "http://localhost:5000", credentials: true }
});
app.set("io", io);
attachSocket(io);

async function start() {
  try {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing. Add it to .env");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✓ MongoDB connected");
    server.listen(PORT, () => console.log(`✓ Smart Expense Tracker running at http://localhost:${PORT}`));
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
}
start();
