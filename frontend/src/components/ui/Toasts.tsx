"use client";

import { useStore } from "@/store/useStore";
import { IconClose } from "@/components/icons";

/** Bottom-right toast stack driven by the store's toast queue. */
export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);

  const color = {
    success: "border-l-status-success",
    error: "border-l-status-clienterr",
    info: "border-l-method-put",
  } as const;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-80 flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-start gap-2 rounded border border-pm-divider border-l-4 ${color[t.kind]} bg-pm-raised px-3 py-2.5 shadow-xl`}
        >
          <span className="flex-1 text-pm-text">{t.message}</span>
          <button className="text-pm-muted hover:text-pm-text" onClick={() => dismiss(t.id)}>
            <IconClose className="text-sm" />
          </button>
        </div>
      ))}
    </div>
  );
}
