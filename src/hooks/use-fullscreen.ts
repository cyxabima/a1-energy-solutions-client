import { useSyncExternalStore } from "react"

function getSnapshot(): boolean {
  return typeof document !== "undefined" && document.fullscreenElement !== null
}

function subscribe(callback: () => void): () => void {
  document.addEventListener("fullscreenchange", callback)
  return () => document.removeEventListener("fullscreenchange", callback)
}

export function useFullscreen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}
