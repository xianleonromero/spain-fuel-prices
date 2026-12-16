"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const CHECK_EVERY_MS = 15_000;

// Asks every 15 seconds whether there's a newer ingest, and only then reloads the data of the page.
// It doesn't reload the whole page: what the user has typed or opened stays as it is.
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    let lastSeen: string | null | undefined;

    async function check() {
      // A hidden tab doesn't need fresh prices; it checks again as soon as it's visible.
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/last-update", { cache: "no-store" });
        if (!response.ok) return;
        const { finishedAt } = (await response.json()) as { finishedAt: string | null };
        if (lastSeen !== undefined && finishedAt !== lastSeen) router.refresh();
        lastSeen = finishedAt;
      } catch {
        // No connection right now: the next check will try again.
      }
    }

    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router]);

  return null;
}