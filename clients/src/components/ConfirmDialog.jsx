import { useEffect, useRef } from "react";

// A small "Are you sure?" popup. Closes on Escape or a click outside.
//
//   <ConfirmDialog open={open} title="Delete?" confirmLabel="Delete" danger
//                  busy={saving} onConfirm={doIt} onCancel={() => setOpen(false)}>
//     This can't be undone.
//   </ConfirmDialog>
export default function ConfirmDialog({ open, title, children, confirmLabel = "Confirm", cancelLabel = "Keep it", danger, busy, onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current && cancelRef.current.focus();
    const onKey = (e) => e.key === "Escape" && !busy && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <h3 id="dialog-title">{title}</h3>
        <div className="muted">{children}</div>
        <div className="modal-actions">
          <button type="button" ref={cancelRef} className="btn btn-outline" disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={`btn ${danger ? "btn-danger" : "btn-primary"}`} disabled={busy} onClick={onConfirm}>
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
