import { Server as SocketIOServer, Socket } from "socket.io";
import type { Server as HTTPServer } from "http";

interface ExtendedSocket extends Socket {
  userId?: string;
  conversationId?: string;
}

interface UserTypingStatus {
  userId: string;
  conversationId: string;
  isTyping: boolean;
}

const typingStatus = new Map<string, UserTypingStatus>();
const userConnections = new Map<string, Set<string>>();

export function setupSocketIO(httpServer: HTTPServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      credentials: true,
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  // Middleware for authentication
  io.use((socket: ExtendedSocket, next) => {
    const userId = socket.handshake.auth.userId || socket.handshake.headers["x-user-id"];
    if (!userId) {
      return next(new Error("Authentication error: No user ID provided"));
    }
    socket.userId = userId;
    next();
  });

  // Connection handler
  io.on("connection", (socket: ExtendedSocket) => {
    const userId = socket.userId!;
    console.log(`[Socket] User ${userId} connected with ID: ${socket.id}`);

    // Track user connections
    if (!userConnections.has(userId)) {
      userConnections.set(userId, new Set());
    }
    userConnections.get(userId)!.add(socket.id);

    // Join user room for private messages
    socket.join(`user:${userId}`);

    // Notify others that user is online
    io.emit("user:online", { userId, timestamp: new Date() });

    // Handle joining a conversation room
    socket.on("conversation:join", ({ conversationId }: { conversationId: string }) => {
      try {
        socket.conversationId = conversationId;
        socket.join(`conversation:${conversationId}`);
        console.log(`[Socket] User ${userId} joined conversation ${conversationId}`);

        // Notify others in conversation that user is online
        io.to(`conversation:${conversationId}`).emit("user:presence", {
          userId,
          isOnline: true,
          conversationId,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error("[Socket] Error joining conversation:", error);
        socket.emit("error", { message: "Failed to join conversation" });
      }
    });

    // Handle leaving a conversation room
    socket.on("conversation:leave", ({ conversationId }: { conversationId: string }) => {
      try {
        socket.leave(`conversation:${conversationId}`);
        console.log(`[Socket] User ${userId} left conversation ${conversationId}`);

        io.to(`conversation:${conversationId}`).emit("user:presence", {
          userId,
          isOnline: false,
          conversationId,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error("[Socket] Error leaving conversation:", error);
      }
    });

    // Handle new message events
    socket.on("message:send", (data: any) => {
      try {
        const { conversationId, messageId, text, timestamp } = data;
        if (!conversationId || !text) {
          socket.emit("error", { message: "Invalid message data" });
          return;
        }

        // Broadcast message to conversation
        io.to(`conversation:${conversationId}`).emit("message:new", {
          messageId,
          conversationId,
          sender: userId,
          text,
          timestamp: timestamp || new Date(),
          isDeleted: false,
        });

        console.log(`[Socket] Message sent in conversation ${conversationId}`);
      } catch (error) {
        console.error("[Socket] Error handling message:send:", error);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    // Handle message edits
    socket.on("message:edit", (data: any) => {
      try {
        const { conversationId, messageId, text, timestamp } = data;
        io.to(`conversation:${conversationId}`).emit("message:edited", {
          messageId,
          conversationId,
          text,
          editedAt: timestamp || new Date(),
        });
      } catch (error) {
        console.error("[Socket] Error handling message:edit:", error);
      }
    });

    // Handle message deletions
    socket.on("message:delete", (data: any) => {
      try {
        const { conversationId, messageId } = data;
        io.to(`conversation:${conversationId}`).emit("message:deleted", {
          messageId,
          conversationId,
          deletedAt: new Date(),
        });
      } catch (error) {
        console.error("[Socket] Error handling message:delete:", error);
      }
    });

    // Handle typing indicators
    socket.on("typing:start", ({ conversationId }: { conversationId: string }) => {
      try {
        const key = `${conversationId}:${userId}`;
        typingStatus.set(key, { userId, conversationId, isTyping: true });

        socket.to(`conversation:${conversationId}`).emit("typing:indicator", {
          conversationId,
          userId,
          isTyping: true,
          timestamp: new Date(),
        });

        console.log(`[Socket] User ${userId} started typing in ${conversationId}`);
      } catch (error) {
        console.error("[Socket] Error handling typing:start:", error);
      }
    });

    socket.on("typing:stop", ({ conversationId }: { conversationId: string }) => {
      try {
        const key = `${conversationId}:${userId}`;
        typingStatus.delete(key);

        socket.to(`conversation:${conversationId}`).emit("typing:indicator", {
          conversationId,
          userId,
          isTyping: false,
          timestamp: new Date(),
        });

        console.log(`[Socket] User ${userId} stopped typing in ${conversationId}`);
      } catch (error) {
        console.error("[Socket] Error handling typing:stop:", error);
      }
    });

    // Handle message reactions
    socket.on("message:react", (data: any) => {
      try {
        const { conversationId, messageId, emoji } = data;
        io.to(`conversation:${conversationId}`).emit("message:reaction", {
          messageId,
          conversationId,
          userId,
          emoji,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error("[Socket] Error handling message:react:", error);
      }
    });

    // Handle notification events
    socket.on("notification:send", (data: any) => {
      try {
        const { targetUserId, type, title, message } = data;
        io.to(`user:${targetUserId}`).emit("notification:new", {
          type,
          title,
          message,
          timestamp: new Date(),
          fromUserId: userId,
        });
      } catch (error) {
        console.error("[Socket] Error handling notification:send:", error);
      }
    });

    // Handle notification read status
    socket.on("notification:read", (data: any) => {
      try {
        const { notificationId } = data;
        socket.emit("notification:ack", { notificationId });
      } catch (error) {
        console.error("[Socket] Error handling notification:read:", error);
      }
    });

    // Handle disconnect
    socket.on("disconnect", () => {
      try {
        const connections = userConnections.get(userId);
        if (connections) {
          connections.delete(socket.id);
          if (connections.size === 0) {
            userConnections.delete(userId);
            console.log(`[Socket] User ${userId} disconnected completely`);
            io.emit("user:offline", { userId, timestamp: new Date() });
          }
        }

        // Clean up typing status
        for (const [key] of typingStatus) {
          if (key.endsWith(`:${userId}`)) {
            typingStatus.delete(key);
          }
        }

        // Leave all rooms
        socket.rooms.forEach((room) => {
          if (room.startsWith("conversation:")) {
            const conversationId = room.replace("conversation:", "");
            io.to(room).emit("user:presence", {
              userId,
              isOnline: false,
              conversationId,
              timestamp: new Date(),
            });
          }
        });

        console.log(`[Socket] User ${userId} socket ${socket.id} disconnected`);
      } catch (error) {
        console.error("[Socket] Error handling disconnect:", error);
      }
    });

    // Error handler
    socket.on("error", (error: any) => {
      console.error(`[Socket] Error from user ${userId}:`, error);
    });
  });

  return io;
}

export function getSocketIO(): SocketIOServer | null {
  if (typeof window === "undefined") {
    return null;
  }
  return (global as any).io;
}

export { ExtendedSocket, UserTypingStatus };
