import { Server as SocketIOServer, Socket } from "socket.io";
import type { Server as HTTPServer } from "http";
import type { NextApiRequest, NextApiResponse } from "next";

interface ExtendedSocket extends Socket {
  userId?: string;
}

interface ExtendedNextApiRequest extends NextApiRequest {
  socket: any;
}

export function setupSocketIO(httpServer: HTTPServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  // Connection pooling and middleware
  io.use((socket: ExtendedSocket, next) => {
    const userId = socket.handshake.auth.userId;
    if (!userId) {
      return next(new Error("Authentication error"));
    }
    socket.userId = userId;
    next();
  });

  // Connection handler
  io.on("connection", (socket: ExtendedSocket) => {
    console.log(`User ${socket.userId} connected:`, socket.id);

    // Join user room
    socket.join(`user:${socket.userId}`);

    // Handle disconnect
    socket.on("disconnect", () => {
      console.log(`User ${socket.userId} disconnected`);
      io.emit("user:offline", { userId: socket.userId });
    });

    // Typing indicator
    socket.on("typing:start", ({ conversationId }) => {
      socket.broadcast.emit("typing:indicator", {
        conversationId,
        userId: socket.userId,
        isTyping: true,
      });
    });

    socket.on("typing:stop", ({ conversationId }) => {
      socket.broadcast.emit("typing:indicator", {
        conversationId,
        userId: socket.userId,
        isTyping: false,
      });
    });

    // User online status
    socket.emit("user:online", { userId: socket.userId });
  });

  return io;
}

export function getSocketIO(): SocketIOServer | null {
  if (typeof window === "undefined") {
    return null;
  }
  return (global as any).io;
}
