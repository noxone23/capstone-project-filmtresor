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
  return (
    <div role="dialog" aria-label="Film löschen">
      <p>"{title}" wirklich löschen?</p>
      {error && <p role="alert">{error}</p>}
      <button onClick={onConfirm} disabled={deleting}>
        Löschen
      </button>{" "}
      <button onClick={onCancel}>Abbrechen</button>
    </div>
  );
}
