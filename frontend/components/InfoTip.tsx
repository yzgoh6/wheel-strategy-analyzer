"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";

interface InfoTipProps {
  text: string;
  size?: "sm" | "md";
}

export default function InfoTip({ text, size = "sm" }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const updatePos = useCallback(() => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    setPos({
      top: rect.top + window.scrollY - 8,
      left: rect.left + window.scrollX + rect.width / 2,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePos();
    function handleClick(e: MouseEvent) {
      if (
        popRef.current && !popRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [open, updatePos]);

  const sz = size === "sm" ? "w-3 h-3 text-[8px]" : "w-3.5 h-3.5 text-[9px]";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center justify-center rounded-full border border-text-muted text-text-muted hover:text-text-secondary hover:border-text-secondary cursor-pointer transition-colors ${sz}`}
      >
        i
      </button>
      {open && createPortal(
        <div
          ref={popRef}
          className="fixed z-[9999] w-56 px-3 py-2 text-xs text-text-primary bg-surface-card border-0.5 border-border rounded-lg shadow-lg"
          style={{
            top: pos.top,
            left: pos.left,
            transform: "translate(-50%, -100%)",
          }}
        >
          {text}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px w-2 h-2 rotate-45 bg-surface-card border-r-0.5 border-b-0.5 border-border" />
        </div>,
        document.body,
      )}
    </>
  );
}
