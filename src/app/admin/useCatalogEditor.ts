"use client";

import { useActionState, useEffect, useState } from "react";

type Save = (form: FormData) => Promise<{ message: string; version?: number }>;
type Result = { message: string; version: number; saved: boolean };

export function useCatalogEditor<Draft extends Record<string, string>>(initial: Draft, version: number, save: Save) {
  const [draft, setDraft] = useState(initial);
  const [savedDraft, setSavedDraft] = useState(initial);
  const dirty = Object.keys(draft).some((key) => draft[key] !== savedDraft[key]);
  const [result, action, pending] = useActionState(async (previous: Result, form: FormData) => {
    const response = await save(form);
    if (response.version !== undefined) {
      setSavedDraft(draft);
      return { message: response.message, version: response.version, saved: true };
    }
    return { message: response.message, version: previous.version, saved: false };
  }, { message: "", version, saved: false });

  useEffect(() => {
    if (!dirty) return;
    function preventLoss(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", preventLoss);
    return () => window.removeEventListener("beforeunload", preventLoss);
  }, [dirty]);

  function change(key: keyof Draft, value: string) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }

  return { draft, dirty, result, action, pending, change };
}
