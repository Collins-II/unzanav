"use client";

import { formatDistanceToNow } from "date-fns";
import { X, Check, AlertCircle, CheckCircle, Clock, DoorOpen, DollarSign, MessageSquare, Megaphone, Wrench } from "lucide-react";
import Link from "next/link";
import type { INotification, NotificationType } from "@/lib/database/models/Notification";

interface NotificationItemProps {
  notification: INotification;
  onMarkAsRead?: (id: string) => void;
  onMarkAsUnread?: (id: string) => void;
  onDelete?: (id: string) => void;
  compact?: boolean;
}

const iconMap: Record<NotificationType, React.ReactNode> = {
  booking_confirmed: <CheckCircle className="h-4 w-4" />,
  booking_cancelled: <X className="h-4 w-4" />,
  booking_reminder: <Clock className="h-4 w-4" />,
  room_available: <DoorOpen className="h-4 w-4" />,
  payment_received: <CheckCircle className="h-4 w-4" />,
  payment_failed: <AlertCircle className="h-4 w-4" />,
  payment_reminder: <Clock className="h-4 w-4" />,
  system_alert: <AlertCircle className="h-4 w-4" />,
  system_maintenance: <Wrench className="h-4 w-4" />,
  system_announcement: <Megaphone className="h-4 w-4" />,
  user_message: <MessageSquare className="h-4 w-4" />,
  room_release_soon: <Clock className="h-4 w-4" />,
};

const colorMap: Record<NotificationType, string> = {
  booking_confirmed: "bg-emerald-100 text-emerald-700",
  booking_cancelled: "bg-red-100 text-red-700",
  booking_reminder: "bg-emerald-100 text-emerald-700",
  room_available: "bg-green-100 text-green-700",
  payment_received: "bg-emerald-100 text-emerald-700",
  payment_failed: "bg-red-100 text-red-700",
  payment_reminder: "bg-amber-100 text-amber-700",
  system_alert: "bg-red-100 text-red-700",
  system_maintenance: "bg-orange-100 text-orange-700",
  system_announcement: "bg-emerald-100 text-emerald-700",
  user_message: "bg-slate-100 text-slate-700",
  room_release_soon: "bg-orange-100 text-orange-700",
};

const priorityColorMap: Record<string, string> = {
  low: "bg-slate-100 text-slate-700",
  normal: "bg-emerald-100 text-emerald-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

export function NotificationItem({
  notification,
  onMarkAsRead,
  onMarkAsUnread,
  onDelete,
  compact = false,
}: NotificationItemProps) {
  const colorClass = colorMap[notification.type] || "bg-slate-100 text-slate-700";
  const icon = iconMap[notification.type];
  const notificationId = notification._id?.toString() || "";

  if (compact) {
    return (
      <div
        className={`flex gap-3 p-3 ${
          !notification.isRead ? "bg-emerald-50" : "bg-white hover:bg-slate-50"
        } border-b border-slate-100 transition-colors`}
      >
        <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${colorClass}`}>
          {icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900 truncate">
              {notification.title}
            </h3>
            {!notification.isRead && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-label="Unread" />
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
          </p>
        </div>

        {!notification.isRead && (
          <button
            onClick={() => onMarkAsRead?.(notificationId)}
            className="shrink-0 text-emerald-700 hover:text-emerald-900"
            aria-label="Mark as read"
          >
            <Check className="h-4 w-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`border-b border-slate-100 px-4 py-4 transition-colors ${
        !notification.isRead ? "bg-emerald-50/60" : "bg-white hover:bg-slate-50"
      }`}
    >
      <div className="flex gap-3">
        {/* Icon */}
        <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colorClass}`}>
          {icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {notification.title}
            </h3>
            {!notification.isRead && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-600" aria-label="Unread" />
            )}
            {notification.priority !== "normal" && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${priorityColorMap[notification.priority]}`}>
                {notification.priority}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-slate-600">
            {notification.message}
          </p>

          {notification.description && (
            <p className="mt-1 text-xs text-slate-500">
              {notification.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
            </span>

            {/* Actions */}
            <div className="flex items-center gap-1">
              {notification.actionUrl && (
                <Link
                  href={notification.actionUrl}
                  className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  onClick={() => onMarkAsRead?.(notificationId)}
                >
                  {notification.actionLabel || "View Details"}
                </Link>
              )}

              {!notification.isRead && (
                <button
                  type="button"
                  onClick={() => onMarkAsRead?.(notificationId)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-emerald-700"
                  title="Mark as read"
                  aria-label="Mark as read"
                >
                  <Check className="h-4 w-4" />
                </button>
              )}

              {notification.isRead && (
                <button
                  type="button"
                  onClick={() => onMarkAsUnread?.(notificationId)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-emerald-700"
                  title="Mark as unread"
                  aria-label="Mark as unread"
                >
                  <AlertCircle className="h-4 w-4" />
                </button>
              )}

              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(notificationId)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
                  title="Delete"
                  aria-label="Delete notification"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
