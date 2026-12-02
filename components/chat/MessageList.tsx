"use client";

import { useEffect, useRef } from "react";
import { formatDistanceToNow } from "date-fns";
import { MoreVertical, Edit2, Trash2 } from "lucide-react";
import type { IMessage } from "@/lib/database/models/Message";

interface MessageListProps {
  messages: (IMessage | any)[];
  currentUserId?: string;
  onDeleteMessage?: (messageId: string) => void;
  onEditMessage?: (messageId: string, text: string) => void;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  typingUsers?: Set<string>;
}

export function MessageList({
  messages,
  currentUserId,
  onDeleteMessage,
  onEditMessage,
  loadingMore = false,
  onLoadMore,
  typingUsers = new Set(),
}: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const isOwnMessage = (senderId: string | any) => {
    const sendId = typeof senderId === "string" ? senderId : senderId?.id || senderId?._id;
    return sendId === currentUserId;
  };

  const getSenderName = (sender: any) => {
    if (typeof sender === "string") return "Unknown";
    return sender?.name || sender?.email || "Unknown";
  };

  const getSenderId = (sender: any) => {
    if (typeof sender === "string") return sender;
    return sender?.id || sender?._id || "";
  };

  return (
    <div
      ref={listRef}
      className="flex flex-1 flex-col-reverse gap-1 overflow-y-auto overscroll-contain bg-slate-50 p-4"
    >
      {/* Scroll anchor */}
      <div ref={messagesEndRef} />

      {/* Typing indicators */}
      {typingUsers.size > 0 && (
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="flex gap-1">
            <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" />
            <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.1s]" />
            <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce [animation-delay:0.2s]" />
          </div>
          <span className="text-xs text-slate-500">
            {Array.from(typingUsers).join(", ")} is typing...
          </span>
        </div>
      )}

      {/* Messages */}
      {messages.length === 0 ? (
        <div className="flex h-40 items-center justify-center text-center">
          <div>
            <p className="text-sm font-medium text-slate-600">No messages yet</p>
            <p className="text-xs text-slate-500">Start a conversation by sending a message</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col-reverse gap-3">
          {messages.map((message) => {
            const isOwn = isOwnMessage(message.sender);
            const senderName = getSenderName(message.sender);
            const senderId = getSenderId(message.sender);

            return (
              <div
                key={message._id?.toString() || Math.random()}
                className={`flex gap-3 ${isOwn ? "flex-row-reverse" : ""}`}
              >
                {/* Avatar */}
                <div
                  className={`h-8 w-8 shrink-0 rounded-full ${
                    isOwn
                      ? "bg-emerald-600"
                      : "bg-slate-300"
                  } flex items-center justify-center text-xs font-semibold text-white`}
                >
                  {senderName.charAt(0).toUpperCase()}
                </div>

                {/* Message bubble */}
                <div
                  className={`group relative max-w-xs rounded-lg px-4 py-2.5 ${
                    isOwn
                      ? "rounded-br-none bg-emerald-600 text-white"
                      : "rounded-bl-none bg-white text-slate-900 shadow-sm"
                  }`}
                >
                  {!isOwn && (
                    <p className="mb-1 text-xs font-semibold text-slate-600">
                      {senderName}
                    </p>
                  )}

                  <p className="break-words text-sm leading-relaxed">
                    {message.text}
                  </p>

                  {/* Message reactions */}
                  {message.reactions && message.reactions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {message.reactions.map((reaction: any, idx: number) => (
                        <span
                          key={idx}
                          className={`rounded-full px-2 py-1 text-xs ${
                            isOwn
                              ? "bg-emerald-700"
                              : "bg-slate-100"
                          }`}
                        >
                          {reaction.emoji} {reaction.users?.length || 0}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="mt-1 text-xs opacity-70">
                    {formatDistanceToNow(new Date(message.createdAt), {
                      addSuffix: true,
                    })}
                    {message.editedAt && " (edited)"}
                  </p>

                  {/* Message actions */}
                  {isOwn && (
                    <div className="absolute right-0 top-0 -translate-y-full translate-x-1/2 opacity-0 transition-opacity group-hover:opacity-100">
                      <div className="flex gap-1 rounded-lg bg-white shadow-lg">
                        {onEditMessage && (
                          <button
                            onClick={() => onEditMessage(message._id!.toString(), message.text)}
                            className="flex h-8 w-8 items-center justify-center rounded text-slate-600 hover:bg-slate-100"
                            title="Edit message"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        )}
                        {onDeleteMessage && (
                          <button
                            onClick={() => onDeleteMessage(message._id!.toString())}
                            className="flex h-8 w-8 items-center justify-center rounded text-red-600 hover:bg-red-50"
                            title="Delete message"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Load more button */}
      {loadingMore && (
        <div className="flex justify-center py-2">
          <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" />
        </div>
      )}
    </div>
  );
}
