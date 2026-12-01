"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSocket } from "./useSocket";
import type { IMessage } from "./database/models/Message";

interface MessageResponse extends Omit<IMessage, "_id" | "conversation" | "sender"> {
  id: string;
  conversationId: string;
  sender: {
    id: string;
    name: string;
    email: string;
  };
}

interface UseMessagesOptions {
  conversationId?: string;
  autoFetch?: boolean;
}

export function useMessages({ conversationId, autoFetch = true }: UseMessagesOptions = {}) {
  const socket = useSocket();
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const pageRef = useRef(1);
  const hasMoreRef = useRef(true);

  // Fetch messages from API
  const fetchMessages = useCallback(
    async (page = 1, limit = 20) => {
      if (!conversationId) return;
      try {
        setLoading(true);
        const response = await fetch(
          `/api/messages/list?conversationId=${conversationId}&page=${page}&limit=${limit}`
        );
        if (!response.ok) throw new Error("Failed to fetch messages");
        const data = await response.json();
        setMessages(data.messages || []);
        hasMoreRef.current = data.pagination?.page < data.pagination?.pages;
        pageRef.current = page;
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch messages");
      } finally {
        setLoading(false);
      }
    },
    [conversationId]
  );

  // Send message
  const sendMessage = useCallback(
    async (text: string) => {
      if (!conversationId || !text.trim()) return;
      try {
        const response = await fetch("/api/messages/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId, text }),
        });
        if (!response.ok) throw new Error("Failed to send message");
        const message = await response.json();
        return message;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Failed to send message";
        setError(errorMsg);
        throw err;
      }
    },
    [conversationId]
  );

  // Edit message
  const editMessage = useCallback(
    async (messageId: string, text: string) => {
      try {
        const response = await fetch("/api/messages/edit", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageId, text }),
        });
        if (!response.ok) throw new Error("Failed to edit message");
        return await response.json();
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Failed to edit message";
        setError(errorMsg);
        throw err;
      }
    },
    []
  );

  // Delete message
  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      const response = await fetch(`/api/messages/delete?messageId=${messageId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete message");
      return await response.json();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Failed to delete message";
      setError(errorMsg);
      throw err;
    }
  }, []);

  // Load more messages
  const loadMore = useCallback(() => {
    if (hasMoreRef.current && !loading) {
      void fetchMessages(pageRef.current + 1);
    }
  }, [loading, fetchMessages]);

  // Start typing indicator
  const startTyping = useCallback(() => {
    if (socket && conversationId) {
      socket.emit("typing:start", { conversationId });
    }
  }, [socket, conversationId]);

  // Stop typing indicator
  const stopTyping = useCallback(() => {
    if (socket && conversationId) {
      socket.emit("typing:stop", { conversationId });
    }
  }, [socket, conversationId]);

  // Setup socket listeners
  useEffect(() => {
    if (!socket || !conversationId) return;

    socket.emit("conversation:join", { conversationId });

    const handleNewMessage = (data: any) => {
      setMessages((prev) => [...prev, data]);
    };

    const handleMessageEdited = (data: any) => {
      setMessages((prev) =>
        prev.map((msg) => (msg.id === data.messageId ? { ...msg, text: data.text, editedAt: data.editedAt } : msg))
      );
    };

    const handleMessageDeleted = (data: any) => {
      setMessages((prev) => prev.filter((msg) => msg.id !== data.messageId));
    };

    const handleTypingIndicator = (data: any) => {
      setTypingUsers((prev) => {
        const updated = new Set(prev);
        if (data.isTyping) {
          updated.add(data.userId);
        } else {
          updated.delete(data.userId);
        }
        return updated;
      });
    };

    const handleMessageReaction = (data: any) => {
      setMessages((prev) =>
        prev.map((msg) => {
          if (msg.id !== data.messageId) return msg;
          const reactions = msg.reactions || [];
          const existingReaction = reactions.find((r: any) => r.emoji === data.emoji);
          if (existingReaction) {
            existingReaction.users.push(data.userId);
          } else {
            reactions.push({ emoji: data.emoji, users: [data.userId] });
          }
          return { ...msg, reactions };
        })
      );
    };

    socket.on("message:new", handleNewMessage);
    socket.on("message:edited", handleMessageEdited);
    socket.on("message:deleted", handleMessageDeleted);
    socket.on("typing:indicator", handleTypingIndicator);
    socket.on("message:reaction", handleMessageReaction);

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("message:edited", handleMessageEdited);
      socket.off("message:deleted", handleMessageDeleted);
      socket.off("typing:indicator", handleTypingIndicator);
      socket.off("message:reaction", handleMessageReaction);
      socket.emit("conversation:leave", { conversationId });
    };
  }, [socket, conversationId]);

  // Auto-fetch on mount
  useEffect(() => {
    if (autoFetch && conversationId) {
      void fetchMessages();
    }
  }, [conversationId, autoFetch, fetchMessages]);

  return {
    messages,
    loading,
    error,
    typingUsers,
    hasMore: hasMoreRef.current,
    fetchMessages,
    sendMessage,
    editMessage,
    deleteMessage,
    loadMore,
    startTyping,
    stopTyping,
  };
}
