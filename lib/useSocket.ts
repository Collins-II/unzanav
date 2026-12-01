"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useSession } from "next-auth/react";

export function useSocket() {
  const { data: session } = useSession();
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [typingUsers, setTypingUsers] = useState<Map<string, Set<string>>>(new Map());

  useEffect(() => {
    if (!session?.user?.id) return;

    const socketUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const socket = io(socketUrl, {
      auth: {
        userId: session.user.id,
      },
      transports: ["websocket", "polling"],
      reconnectionDelay: 1000,
      reconnection: true,
      reconnectionAttempts: 5,
    });

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
      setIsConnected(true);
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected");
      setIsConnected(false);
    });

    socket.on("user:online", ({ userId }: { userId: string }) => {
      setOnlineUsers((prev) => new Set([...prev, userId]));
    });

    socket.on("user:offline", ({ userId }: { userId: string }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    });

    socket.on(
      "typing:indicator",
      ({ conversationId, userId, isTyping }: { conversationId: string; userId: string; isTyping: boolean }) => {
        setTypingUsers((prev) => {
          const next = new Map(prev);
          if (isTyping) {
            if (!next.has(conversationId)) {
              next.set(conversationId, new Set());
            }
            next.get(conversationId)!.add(userId);
          } else {
            const typing = next.get(conversationId);
            if (typing) {
              typing.delete(userId);
              if (typing.size === 0) {
                next.delete(conversationId);
              }
            }
          }
          return next;
        });
      }
    );

    socket.on("connect_error", (error: Error) => {
      console.error("Socket connection error:", error);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [session?.user?.id]);

  const sendTypingStart = (conversationId: string) => {
    socketRef.current?.emit("typing:start", { conversationId });
  };

  const sendTypingStop = (conversationId: string) => {
    socketRef.current?.emit("typing:stop", { conversationId });
  };

  const emit = (event: string, data: unknown) => {
    socketRef.current?.emit(event, data);
  };

  const on = (event: string, callback: (data: unknown) => void) => {
    socketRef.current?.on(event, callback);
  };

  const off = (event: string, callback: (data: unknown) => void) => {
    socketRef.current?.off(event, callback);
  };

  return {
    socket: socketRef.current,
    isConnected,
    onlineUsers,
    typingUsers,
    sendTypingStart,
    sendTypingStop,
    emit,
    on,
    off,
  };
}
