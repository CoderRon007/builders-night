import { useEffect } from "react";

// Keep the screen awake (host iPad, stage screen). Safari/iPadOS 16.4+, Chrome, Edge.
export function useWakeLock(enabled = true) {
  useEffect(() => {
    if (!enabled || !("wakeLock" in navigator)) return;
    let lock = null;
    let stopped = false;
    const request = async () => {
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        /* denied or unsupported: ignore */
      }
    };
    const onVis = () => document.visibilityState === "visible" && !stopped && request();
    request();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, [enabled]);
}
