import { useEffect, useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import Icon from "./icons";

type Props = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
};

const FOCUSABLE = "button, a[href], input, select, textarea";

// frame for dialogs: background, window with title and close button, focus handling
export default function Modal({ title, subtitle, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    return () => opener?.focus();
  }, []);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
      return;
    }
    if (e.key !== "Tab" || !dialogRef.current) return;
    const items = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <button
          type="button"
          className="modal-close"
          aria-label="Schließen"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
        <h2 id={titleId}>
          {title}
          {/* only for the eye, so the name of the dialog stays the title */}
          {subtitle && (
            <span className="modal-subtitle" aria-hidden="true">
              {subtitle}
            </span>
          )}
        </h2>
        {children}
      </div>
    </div>
  );
}
