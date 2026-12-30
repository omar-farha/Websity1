"use client";

import { useSyncExternalStore } from "react";
import { DAYLIGHT_KEY as KEY } from "./daylightScript";

// Day or night in the city, chosen by the visitor and remembered.
const listeners = new Set<() => void>();

export const isNight = () => document.documentElement.dataset.night !== undefined;

export function setNight(night: boolean) {
  if (night) document.documentElement.dataset.night = "";
  else delete document.documentElement.dataset.night;
  try {
    localStorage.setItem(KEY, night ? "1" : "0");
  } catch {
    // Storage can be blocked; the choice then lasts for this page only.
  }
  listeners.forEach((listener) => listener());
}

export function onDaylight(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useNight = () => useSyncExternalStore(onDaylight, isNight, () => false);
