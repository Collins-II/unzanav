"use client";

import { useState, useMemo } from "react";
import { X, Phone, Info } from "lucide-react";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { useMessages } from "@/lib/useMessages";
import { useSession } from "next-auth/react";
import type { IMessage } from "@/lib/database/models/Message";

interface ChatWindowProps {
  conversationId: string;
  conversationName?: string;
  onClose?: () => void;
  onInfo?: () => void;
}

export function ChatWindow({
  conversationId,
  conversationName = "Chat",
  onClose,
  onInfo,
}: ChatWindowProps) {
  const { data: session } = useSession();
  const {
    messages,
    loading,
    error,
    typingUsers,
    sendMessage,
    editMessage,
    deleteMessage,
    startTyping,
    stopTyping,
  } = useMessages({ conversationId });

  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  const handleSendMessage = async (text: string) => {
    try {
      await sendMessage(text);
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  const handleEditMessage = (messageId: string, text: string) => {
    setEditingMessageId(messageId);
    setEditingText(text);
  };

  const handleSaveEdit = async () => {
    if (!editingMessageId || !editingText.trim()) return;
    try {
      await editMessage(editingMessageId, editingText);
      setEditingMessageId(null);
      setEditingText("");
    } catch (err) {
      console.error("Failed to edit message:", err);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm("Are you sure you want to delete this message?")) return;
    try {
      await deleteMessage(messageId);
    } catch (err) {
      console.error("Failed to delete message:", err);
    }
  };

  const typingUserNames = useMemo(() => {
    const names: string[] = [];
    typingUsers.forEach((userId) => {
      // This would need to be enhanced with actual user data from props
      names.push(`User ${userId.substring(0, 8)}`);
    });
    return names;
  }, [typingUsers]);

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex-1 min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-900">
            {conversationName}
          </h2>
          {typingUserNames.length > 0 && (
            <p className="truncate text-xs text-emerald-600 font-medium">
              {typingUserNames.join(", ")} {typingUserNames.length === 1 ? "is" : "are"} typing...
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onInfo}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100"
            title="Conversation info"
            aria-label="Conversation info"
          >
            <Info className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => {}}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100"
            title="Start call"
            aria-label="Start call"
          >
            <Phone className="h-5 w-5" />
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100"
              title="Close"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div role="alert" className="border-b border-amber-200 bg-amber-50 px-4 py-2.5">
          <p className="text-sm text-amber-900">{error}</p>
        </div>
      )}

      {/* Messages */}
      {loading && messages.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-200">
              <div className="h-2 w-2 rounded-full bg-slate-400 animate-pulse" />
            </div>
            <p className="text-sm text-slate-600">Loading messages...</p>
          </div>
        </div>
      ) : (
        <MessageList
          messages={messages}
          currentUserId={session?.user?.id}
          onDeleteMessage={handleDeleteMessage}
          onEditMessage={handleEditMessage}
          typingUsers={new Set(typingUserNames)}
        />
      )}

      {/* Edit mode */}
      {editingMessageId && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="flex-1 text-sm text-slate-600">
              Editing: {editingText.substring(0, 50)}...
            </span>
            <button
              onClick={() => {
                setEditingMessageId(null);
                setEditingText("");
              }}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Input */}
      <MessageInput
        onSendMessage={handleSendMessage}
        onTyping={startTyping}
        onStopTyping={stopTyping}
        disabled={loading}
        placeholder={editingMessageId ? "Edit message..." : "Type a message..."}
      />
    </div>
  );
}
