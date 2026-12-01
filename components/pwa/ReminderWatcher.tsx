"use client";

import { useEffect } from "react";
import { useSettings } from "@/features/settings/settings-context";
import { dateKey } from "@/lib/domain/dates";

const FIRED_KEY = "naamjap:reminder-fired";

// Shows the daily reminder while the app is open. Browsers do not allow background reminders without a push server.
export function ReminderWatcher() {
  const { t, settings } = useSettings();

  useEffect(() => {
    if (!settings.reminderTime) return;
    const check = () => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const today = dateKey(now);
      if (hhmm !== settings.reminderTime) return;
      if (window.localStorage.getItem(FIRED_KEY) === today) return;
      window.localStorage.setItem(FIRED_KEY, today);
      new Notification(t.app.name, { body: t.settings.reminderBody, icon: "/icons/icon-192.png" });
    };
    check();
    const id = window.setInterval(check, 30_000);
    return () => window.clearInterval(id);
  }, [settings.reminderTime, t.app.name, t.settings.reminderBody]);

  return null;
}
