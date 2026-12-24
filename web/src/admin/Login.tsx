import { useState, type FormEvent } from "react";
import { AdminRequestError } from "../api.js";
import { admin } from "../i18n/admin.js";
import styles from "./admin.module.css";

export function Login({
  onLogin,
  expired,
}: {
  onLogin: (login: string, password: string) => Promise<void>;
  expired: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const { session } = admin;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    try {
      await onLogin(String(fields.get("login") ?? ""), String(fields.get("password") ?? ""));
    } catch (failure) {
      const code = failure instanceof AdminRequestError ? failure.code : "INTERNAL";
      setError(
        code === "RATE_LIMITED" ? session.rateLimited
          : code === "UNAUTHENTICATED" || code === "INVALID_INPUT" ? session.badCredentials
          : admin.request.error,
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={(event) => { void submit(event); }}>
      <h1>{session.title}</h1>
      {expired && <p role="status">{session.expired}</p>}
      <label>{session.login}<input name="login" autoComplete="username" required /></label>
      <label>{session.password}<input type="password" name="password" autoComplete="current-password" required /></label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button className={styles.primary} type="submit" disabled={pending}>{session.signIn}</button>
    </form>
  );
}
