import { useEffect, useRef } from "react";
import { admin } from "../i18n/admin.js";
import styles from "./admin.module.css";

export function ConfirmDialog({
  question,
  action,
  pending = false,
  error,
  onConfirm,
  onCancel,
}: {
  question: string;
  action: string;
  pending?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const opener = document.activeElement;
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  return (
    <dialog
      className={styles.dialog}
      ref={dialog}
      aria-label={question}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
    >
      <p>{question}</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} disabled={pending} onClick={onCancel}>
          {admin.kitten.cancel}
        </button>
        <button type="button" className={styles.danger} disabled={pending} onClick={onConfirm}>{action}</button>
      </div>
    </dialog>
  );
}
