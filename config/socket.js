const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { getSecret } = require("./config/secrets");

module.exports = async function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });
  
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("No token"));

      const JWT_SECRET = await getSecret("JWT_SECRET");
      jwt.verify(token, JWT_SECRET);

      next();
    } catch (err) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log("Socket connected:", socket.id);

    socket.on("disconnect", () => {
      console.log("Socket disconnected:", socket.id);
    });
  });

  return io;
};
