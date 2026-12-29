"use client";

import { useEffect, useState } from "react";

const TOAST_MS = 5000;

/** A few words that go away by themselves. */
export function useToast(first: string) {
  const [toast, setToast] = useState(first);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  return [toast, setToast] as const;
}
