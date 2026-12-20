"use client";

import { useActionState } from "react";
import { btn, input, label } from "@/components/ui";
import { savePost } from "../../actions";

export function SavePostForm({ jobId, needsApproval }: { jobId: string; needsApproval: boolean }) {
  const [state, action, pending] = useActionState(savePost, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="jobId" value={jobId} />
      <div>
        <label className={label} htmlFor="caption">Caption</label>
        <textarea id="caption" name="caption" rows={3} maxLength={500} className={input} placeholder="Festive look for Diwali ✨" />
      </div>
      <p className="text-xs text-zinc-500">
        A &quot;Virtually styled · AI&quot; label is always added.{" "}
        {needsApproval
          ? "This look uses items from a brand on Pehno, so it goes public after the brand approves it."
          : "It will be public right away with a shareable link."}
      </p>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button className={btn} disabled={pending}>{pending ? "Saving…" : "Save as post"}</button>
    </form>
  );
}
