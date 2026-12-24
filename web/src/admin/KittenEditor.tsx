import { useState, type FormEvent } from "react";
import { colours, fieldsSchema, sexes, statuses, type Fields } from "../../../shared/src/catalog.js";
import type { AdminKitten, Edit } from "../../../shared/src/contracts.js";
import { AdminRequestError } from "../api.js";
import { admin } from "../i18n/admin.js";
import { PhotoEditor, type PhotoActions } from "./PhotoEditor.js";
import styles from "./admin.module.css";

type FieldName = keyof Fields;

export function KittenEditor({
  kitten,
  onSave,
  photos,
}: {
  kitten?: AdminKitten;
  onSave: (fields: Fields, edit?: Edit) => Promise<void>;
  photos?: PhotoActions;
}) {
  const { fields, kitten: labels, errors } = admin;
  const [pending, setPending] = useState(false);
  const [photoPending, setPhotoPending] = useState(false);
  const [invalid, setInvalid] = useState<FieldName>();
  const [feedback, setFeedback] = useState<{ success: boolean; message: string }>();
  const title = kitten ? labels.editTitle : labels.create;

  function reportField(form: HTMLFormElement, name: string | undefined) {
    if (!name || !["name", "sex", "colour", "birthDate", "status"].includes(name)) return;
    setInvalid(name as FieldName);
    const input = form.elements.namedItem(name);
    if (input instanceof HTMLElement) input.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || photoPending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const outcome = fieldsSchema.safeParse({
      name: data.get("name"),
      sex: data.get("sex"),
      colour: data.get("colour"),
      birthDate: data.get("birthDate"),
      status: data.get("status"),
    });
    setInvalid(undefined);
    setFeedback(undefined);
    if (!outcome.success) {
      reportField(form, String(outcome.error.issues[0]?.path[0] ?? ""));
      setFeedback({ success: false, message: errors.field });
      return;
    }

    setPending(true);
    try {
      await onSave(outcome.data, kitten
        ? { ...outcome.data, published: data.has("published") }
        : undefined);
      setFeedback({ success: true, message: labels.saved });
    } catch (failure) {
      const code = failure instanceof AdminRequestError ? failure.code : "INTERNAL";
      if (failure instanceof AdminRequestError) reportField(form, failure.field);
      setFeedback({
        success: false,
        message: code === "PHOTO_REQUIRED" ? errors.photoRequired
          : code === "INVALID_INPUT" ? errors.field : errors.saveFailed,
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <h1>{title}</h1>
      <form className={styles.form} onSubmit={(event) => { void submit(event); }}>
        <label>{labels.name}
          <input name="name" defaultValue={kitten?.name} required maxLength={80} aria-invalid={invalid === "name"} />
        </label>
        <label>{fields.sex}
          <select name="sex" defaultValue={kitten?.sex ?? ""} required aria-invalid={invalid === "sex"}>
            <option value="" disabled>—</option>
            {sexes.map((sex) => <option key={sex} value={sex}>{admin.sex[sex]}</option>)}
          </select>
        </label>
        <label>{fields.colour}
          <select name="colour" aria-describedby="provisional-colours" defaultValue={kitten?.colour ?? ""} required aria-invalid={invalid === "colour"}>
            <option value="" disabled>—</option>
            {colours.map((colour) => <option key={colour} value={colour}>{admin.colour[colour]}</option>)}
          </select>
        </label>
        <small id="provisional-colours">{admin.provisionalColours}</small>
        <label>{fields.birthDate}
          <input
            type="date"
            name="birthDate"
            defaultValue={kitten?.birthDate}
            required
            aria-invalid={invalid === "birthDate"}
          />
        </label>
        <label>{fields.status}
          <select name="status" defaultValue={kitten?.status ?? "available"} aria-invalid={invalid === "status"}>
            {statuses.map((status) => <option key={status} value={status}>{admin.status[status]}</option>)}
          </select>
        </label>
        {kitten ? (
          <label className={styles.check}>
            <input
              type="checkbox"
              name="published"
              defaultChecked={kitten.published}
              disabled={kitten.photos.length === 0}
            />
            {labels.publish}
          </label>
        ) : <p>{admin.photos.saveFirst}</p>}
        {kitten?.photos.length === 0 && <p>{errors.photoRequired}</p>}
        {feedback && (
          <p role={feedback.success ? "status" : "alert"} className={feedback.success ? undefined : styles.error}>
            <span>{feedback.message}</span>
          </p>
        )}
        <button type="submit" className={styles.primary} disabled={pending || photoPending}>{labels.save}</button>
      </form>
      {kitten && photos && (
        <PhotoEditor
          kitten={kitten}
          pending={pending || photoPending}
          onPendingChange={setPhotoPending}
          {...photos}
        />
      )}
    </>
  );
}
