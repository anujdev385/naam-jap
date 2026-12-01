"use client";

import { useSyncExternalStore } from "react";

export type PermissionState = NotificationPermission | "unsupported";

const CHANGE_EVENT = "naamjap:notification-permission";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("focus", onChange);
  };
}

function read(): PermissionState {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
}

// Call after requesting permission so every subscriber re-reads the value.
export function notifyPermissionChanged(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// Server render reports "unsupported". The real value is applied after hydration, so markup never mismatches.
export function useNotificationPermission(): PermissionState {
  return useSyncExternalStore(subscribe, read, () => "unsupported");
}
