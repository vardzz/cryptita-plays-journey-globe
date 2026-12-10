import { useState } from "react";

function detectWebGL(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

/**
 * Feature-detects WebGL support once on mount.
 */
export function useWebGLSupport(): boolean {
  const [supported] = useState<boolean>(() => detectWebGL());
  return supported;
}
