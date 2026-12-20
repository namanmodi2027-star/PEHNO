"use client";

import { useActionState } from "react";
import { btn, input, label } from "@/components/ui";
import { devLogin } from "./actions";

export function LoginForm({ defaultRole }: { defaultRole: "creator" | "brand" }) {
  const [state, action, pending] = useActionState(devLogin, {});
  return (
    <form action={action} className="space-y-4">
      <fieldset className="flex gap-2">
        {(["creator", "brand"] as const).map((r) => (
          <label key={r} className="flex-1">
            <input type="radio" name="role" value={r} defaultChecked={r === defaultRole} className="peer sr-only" />
            <span className="block cursor-pointer rounded-xl border border-zinc-300 py-2 text-center text-sm font-semibold capitalize peer-checked:border-rose-600 peer-checked:bg-rose-50 peer-checked:text-rose-700">
              {r}
            </span>
          </label>
        ))}
      </fieldset>
      <div>
        <label className={label} htmlFor="handle">Handle</label>
        <input id="handle" name="handle" required placeholder="riya.styles" className={input} />
      </div>
      <div>
        <label className={label} htmlFor="displayName">Name (or brand name)</label>
        <input id="displayName" name="displayName" placeholder="Riya Sharma" className={input} />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button className={`${btn} w-full`} disabled={pending}>
        {pending ? "Signing in…" : "Continue"}
      </button>
    </form>
  );
}
