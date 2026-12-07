"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { publicDestination } from "@/lib/admin/leave";

const idleMs = 10 * 60 * 1000;

export default function AdminSessionGuard() {
  const router = useRouter();
  useEffect(() => {
    let lastActivity = Date.now();
    const renew = () => { lastActivity = Date.now(); };
    const enforce = () => {
      if (Date.now() - lastActivity < idleMs) return;
      const form = document.createElement("form");
      form.method = "post";
      form.action = "/admin/logout";
      document.body.append(form);
      form.submit();
    };
    function confirmExit(event: MouseEvent) {
      if (event.defaultPrevented || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || link.origin !== location.origin) return;
      const next = publicDestination(link.pathname + link.search + link.hash);
      if (!next) return;
      event.preventDefault();
      event.stopPropagation();
      router.push("/admin/leave?" + new URLSearchParams({ next }));
    }
    const timer = window.setInterval(enforce, 1000);
    document.addEventListener("pointerdown", renew);
    document.addEventListener("keydown", renew);
    document.addEventListener("visibilitychange", enforce);
    document.addEventListener("click", confirmExit, true);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("pointerdown", renew);
      document.removeEventListener("keydown", renew);
      document.removeEventListener("visibilitychange", enforce);
      document.removeEventListener("click", confirmExit, true);
    };
  }, [router]);
  return null;
}
