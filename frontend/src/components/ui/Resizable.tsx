"use client";

import { useCallback, useRef, useState } from "react";

interface Props {
  direction: "horizontal" | "vertical";
  /** Initial size of the first pane, in pixels. */
  initial: number;
  min: number;
  max: number;
  first: React.ReactNode;
  second: React.ReactNode;
  className?: string;
}

/**
 * A two-pane split with a draggable divider. Used for the sidebar/main split
 * (horizontal) and the request/response split (vertical) — giving the app
 * Postman's resizable layout without a third-party dependency.
 */
export function Resizable({ direction, initial, min, max, first, second, className }: Props) {
  const [size, setSize] = useState(initial);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const isHorizontal = direction === "horizontal";

  const onMouseDown = useCallback(() => {
    dragging.current = true;
    document.body.style.userSelect = "none";
    document.body.style.cursor = isHorizontal ? "col-resize" : "row-resize";

    const onMove = (e: MouseEvent) => {
      if (!dragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const next = isHorizontal ? e.clientX - rect.left : e.clientY - rect.top;
      setSize(Math.min(max, Math.max(min, next)));
    };
    const onUp = () => {
      dragging.current = false;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, [isHorizontal, min, max]);

  return (
    <div
      ref={containerRef}
      className={`flex ${isHorizontal ? "flex-row" : "flex-col"} ${className ?? ""}`}
    >
      <div
        style={isHorizontal ? { width: size } : { height: size }}
        className="min-h-0 min-w-0 shrink-0"
      >
        {first}
      </div>
      <div
        onMouseDown={onMouseDown}
        className={`group relative shrink-0 ${
          isHorizontal ? "w-px cursor-col-resize" : "h-px cursor-row-resize"
        } bg-pm-border`}
      >
        <div
          className={`absolute bg-transparent transition-colors group-hover:bg-orange/60 ${
            isHorizontal ? "inset-y-0 -left-1 w-2" : "inset-x-0 -top-1 h-2"
          }`}
        />
      </div>
      <div className="min-h-0 min-w-0 flex-1">{second}</div>
    </div>
  );
}
