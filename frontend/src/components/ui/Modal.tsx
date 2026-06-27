"use client";

import { useEffect } from "react";
import { IconClose } from "@/components/icons";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
}

/** A centered, dimmed modal dialog. Closes on Escape or backdrop click. */
export function Modal({ open, title, onClose, children, footer, width = "max-w-lg" }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[1px]"
      onMouseDown={onClose}
    >
      <div
        className={`w-full ${width} mx-4 rounded-lg border border-pm-divider bg-pm-panel shadow-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-pm-border px-4 py-3">
          <h2 className="font-semibold text-pm-text">{title}</h2>
          <button className="pm-btn-ghost p-1" onClick={onClose} aria-label="Close">
            <IconClose className="text-base" />
          </button>
        </div>
        <div className="px-4 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-pm-border px-4 py-3">{footer}</div>
        )}
      </div>
    </div>
  );
}
