import { useEffect, useRef } from "react";

type Props = {
  title: string;
  error: string;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// asks once more before a movie is deleted, the list decides what happens on confirm
export default function ConfirmDeleteDialog({
  title,
  error,
  deleting,
  onConfirm,
  onCancel,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    return () => opener?.focus();
  }, []);

  return (
    <div
      ref={dialogRef}
      className="confirm-dialog"
      role="dialog"
      aria-label="Film löschen"
      aria-modal="true"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
          return;
        }
        if (e.key !== "Tab" || !dialogRef.current) return;
        const buttons = dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not(:disabled)",
        );
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === dialogRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }}
    >
      <p>"{title}" wirklich löschen?</p>
      {error && <p role="alert">{error}</p>}
      <button onClick={onConfirm} disabled={deleting}>
        Löschen
      </button>{" "}
      <button onClick={onCancel}>Abbrechen</button>
    </div>
  );
}
