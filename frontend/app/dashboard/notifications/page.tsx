"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, CheckCheck } from "lucide-react";
import NotificationService, { type NotificationType } from "@/lib/api/services/Notification.Service";

function timeAgo(dateString: string): string {
  const now = Date.now();
  const then = new Date(dateString).getTime();
  const seconds = Math.floor((now - then) / 1000);

  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const levelColors: Record<string, string> = {
  info: "border-l-slate-400",
  success: "border-l-emerald-400",
  warning: "border-l-amber-400",
  error: "border-l-red-400",
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await NotificationService.getNotifications();
        if (!cancelled) setNotifications(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load notifications");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  async function handleMarkRead(id: string) {
    await NotificationService.markAsRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  }

  async function handleMarkAllRead() {
    await NotificationService.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading notifications...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-16 text-center shadow-sm">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
            <BellOff className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="mb-1.5 text-[15px] font-semibold text-slate-900">No notifications</h3>
          <p className="text-[13px] text-slate-400">You will be notified here of important updates.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <ul className="divide-y divide-slate-100">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className={`border-l-4 bg-white px-5 py-4 transition hover:bg-slate-50 ${!notification.is_read ? levelColors[notification.level ?? "info"] : "border-l-transparent"}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm ${!notification.is_read ? "font-semibold text-slate-900" : "text-slate-600"}`}>
                      {notification.title || notification.message || notification.body || "Notification"}
                    </p>
                    {notification.title && (notification.message || notification.body) && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {notification.message || notification.body}
                      </p>
                    )}
                    {notification.created_at && (
                      <p className="mt-1 text-xs text-slate-400">{timeAgo(notification.created_at)}</p>
                    )}
                  </div>
                  {!notification.is_read && (
                    <button
                      onClick={() => handleMarkRead(notification.id)}
                      className="flex-shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      aria-label="Mark as read"
                    >
                      <Bell className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
