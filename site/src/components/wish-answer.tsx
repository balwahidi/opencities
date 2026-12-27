"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { nameOf } from "@/lib/world";
import { useText } from "./text";

/** Nothing happens until someone presses the button, because some mail programs open every link by themselves. */
export function WishAnswer() {
  const { t, language } = useText(), q = useSearchParams(), id = q.get("w") ?? "", key = q.get("k") ?? "", city = q.get("c") ?? "", stop = q.get("stop") === "1";
  const [name, setName] = useState(""), [state, setState] = useState<"ask" | "busy" | "on" | "off" | "old" | "failed">("ask");
  useEffect(() => { let here = true; void nameOf(city, language).then((n) => { if (here) setName(n); }); return () => { here = false; }; }, [city, language]);
  const send = async () => {
    setState("busy");
    const r = await fetch(`/api/wishes/answer?w=${encodeURIComponent(id)}&k=${encodeURIComponent(key)}${stop ? "&stop=1" : ""}`, { method: "POST" }).catch(() => null);
    setState(r?.ok ? ((await r.json()) as { now: "on" | "off" | "old" }).now : "failed");
  };
  const says = { on: "wish.done", off: "wish.stopped", old: "wish.old", failed: "wish.failed" } as const;
  if (!name) return null;
  if (state !== "ask" && state !== "busy") return <p role="status" className="text-2xl">{t(says[state], { city: name })}</p>;
  return (
    <>
      <h1 className="text-[clamp(1.75rem,5vw,2.75rem)] leading-tight">{t(stop ? "wish.stop" : "mail.confirm.subject", { city: name })}</h1>
      <button onClick={send} disabled={state === "busy"} className="min-h-12 justify-self-start rounded-lg bg-[#0b5cad] px-6 font-semibold text-white hover:brightness-110 disabled:opacity-60">{t(stop ? "mail.stop" : "mail.confirm.button")}</button>
    </>
  );
}
