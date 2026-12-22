"use client";
import { useState } from "react";

export function CopyButton({ text, label, disabled }: { text: string; label: string; disabled?: boolean }) {
  const [state, setState] = useState<"done" | "failed">();
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState("done"); } catch { setState("failed"); }
    setTimeout(() => setState(undefined), 2000);
  };
  return <button type="button" className="btn quiet small" disabled={disabled} onClick={copy}><span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Could not copy" : label}</span></button>;
}

export function DownloadButton({ text, name, type, label }: { text: string; name: string; type: string; label: string }) {
  const save = () => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    Object.assign(document.createElement("a"), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <button type="button" className="btn quiet small" onClick={save}>{label}</button>;
}
