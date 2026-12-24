import { useEffect, useRef, useState } from "react";
import type { AdminKitten } from "../../../shared/src/contracts.js";
import { AdminRequestError } from "../api.js";
import { admin } from "../i18n/admin.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import styles from "./admin.module.css";

export interface PhotoActions {
  onUpload: (file: File) => Promise<void>;
  onOrder: (photoIds: string[]) => Promise<void>;
  onRemove: (photoId: string) => Promise<void>;
}

export function PhotoEditor({
  kitten,
  pending,
  onPendingChange,
  onUpload,
  onOrder,
  onRemove,
}: PhotoActions & {
  kitten: AdminKitten;
  pending: boolean;
  onPendingChange: (pending: boolean) => void;
}) {
  const [removeId, setRemoveId] = useState<string>();
  const [error, setError] = useState<string>();
  const [focusAfter, setFocusAfter] = useState<string>();
  const uploadInput = useRef<HTMLInputElement>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const labels = admin.photos;

  useEffect(() => {
    if (pending || focusAfter === undefined) return;
    if (focusAfter) rows.current.get(focusAfter)?.focus();
    else uploadInput.current?.focus();
    setFocusAfter(undefined);
  }, [focusAfter, pending]);

  async function change(action: () => Promise<void>, focus: string, deleting = false) {
    if (pending) return;
    setError(undefined);
    onPendingChange(true);
    try {
      await action();
      if (deleting) setRemoveId(undefined);
      setFocusAfter(focus);
    } catch (failure) {
      const code = failure instanceof AdminRequestError ? failure.code : "INTERNAL";
      setError(
        code === "TOO_LARGE" ? admin.errors.tooLarge
          : code === "INVALID_IMAGE" || code === "INVALID_INPUT" ? admin.errors.invalidImage
          : code === "ORDER_CONFLICT" ? admin.errors.orderConflict
          : code === "PHOTO_REQUIRED" ? admin.errors.photoRequired
          : deleting ? admin.errors.deleteFailed : admin.errors.saveFailed,
      );
    } finally {
      onPendingChange(false);
    }
  }

  function move(from: number, to: number) {
    const ordered = kitten.photos.map(({ id }) => id);
    const id = ordered[from];
    if (!id || to < 0 || to >= ordered.length || from === to) return;
    ordered.splice(from, 1);
    ordered.splice(to, 0, id);
    void change(() => onOrder(ordered), id);
  }

  return (
    <section className={styles.photoEditor}>
      <h2>{labels.title}</h2>
      <label className={styles.upload}>
        {labels.add}
        <input
          type="file"
          ref={uploadInput}
          accept="image/jpeg,image/png,image/webp"
          aria-describedby="photo-requirements"
          disabled={pending}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void change(() => onUpload(file), "");
          }}
        />
      </label>
      <p id="photo-requirements">{labels.requirements}</p>
      {pending && <p role="status">{admin.request.loading}</p>}
      {error && !removeId && <p role="alert" className={styles.error}>{error}</p>}
      <ol className={styles.photoList}>
        {kitten.photos.map((photo, index) => {
          const image = photo.variants[0];
          const description = admin.gallery.photo({ name: kitten.name, n: index + 1, total: kitten.photos.length });
          return (
            <li
              key={photo.id}
              className={styles.photo}
              tabIndex={-1}
              aria-label={description}
              ref={(node) => {
                if (node) rows.current.set(photo.id, node);
                else rows.current.delete(photo.id);
              }}
            >
              {image && (
                <img
                  src={image.url}
                  alt={description}
                  width={image.width}
                  height={image.height}
                  loading="lazy"
                />
              )}
              {index === 0 && <p>{labels.cover}</p>}
              <div className={styles.actions}>
                {index !== 0 && (
                  <button type="button" className={styles.secondary} disabled={pending} onClick={() => move(index, 0)}>
                    {labels.setCover}
                  </button>
                )}
                <button type="button" className={styles.secondary} disabled={pending || index === 0}
                  onClick={() => move(index, index - 1)}>
                  {labels.moveUp}
                </button>
                <button type="button" className={styles.secondary} disabled={pending || index === kitten.photos.length - 1}
                  onClick={() => move(index, index + 1)}>
                  {labels.moveDown}
                </button>
                <button type="button" className={styles.secondary} disabled={pending}
                  onClick={() => { setError(undefined); setRemoveId(photo.id); }}>
                  {labels.remove}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      {removeId && (
        <ConfirmDialog
          question={labels.confirmRemove}
          action={admin.deletion.action}
          pending={pending}
          error={error}
          onCancel={() => { setRemoveId(undefined); setError(undefined); }}
          onConfirm={() => {
            const index = kitten.photos.findIndex(({ id }) => id === removeId);
            const nextId = kitten.photos[index + 1]?.id ?? kitten.photos[index - 1]?.id ?? "";
            void change(() => onRemove(removeId), nextId, true);
          }}
        />
      )}
    </section>
  );
}
