import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { statuses, type Fields, type Status } from "../../../shared/src/catalog.js";
import type { AdminKitten, Edit, Session } from "../../../shared/src/contracts.js";
import { adminMetadata } from "../../../shared/src/metadata.js";
import {
  AdminRequestError,
  createAdminKitten,
  deleteAdminKitten,
  getAdminKitten,
  listAdminKittens,
  orderAdminPhotos,
  readSession,
  removeAdminPhoto,
  signIn,
  signOut,
  updateAdminKitten,
  uploadAdminPhoto,
  usePublicRequest,
} from "../api.js";
import { useRouteMetadata } from "../components/RouteMetadata.js";
import { admin } from "../i18n/admin.js";
import { ConfirmDialog } from "./ConfirmDialog.js";
import { KittenEditor } from "./KittenEditor.js";
import { Login } from "./Login.js";
import styles from "./admin.module.css";

function AdminRequestState({ state, retry }: { state: "loading" | "error"; retry: () => void }) {
  return (
    <div>
      <p role={state === "loading" ? "status" : "alert"}>{admin.request[state]}</p>
      {state === "error" && (
        <button className={styles.secondary} type="button" onClick={retry}>{admin.request.retry}</button>
      )}
    </div>
  );
}

function isExpired(error: unknown) {
  return error instanceof AdminRequestError && error.code === "UNAUTHENTICATED";
}

export function AdminList({
  kittens,
  onStatus,
  onDelete,
}: {
  kittens: readonly AdminKitten[];
  onStatus: (id: string, status: Status) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [target, setTarget] = useState<AdminKitten>();
  const [error, setError] = useState<string>();
  const { kitten: labels, deletion } = admin;

  async function changeStatus(id: string, status: Status) {
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      await onStatus(id, status);
    } catch {
      setError(admin.errors.saveFailed);
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (!target || pending) return;
    setPending(true);
    setError(undefined);
    try {
      await onDelete(target.id);
      setTarget(undefined);
    } catch {
      setError(admin.errors.deleteFailed);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className={styles.heading}>
        <h1>{labels.title}</h1>
        <Link className={styles.primary} to="/admin/kittens/new">{labels.add}</Link>
      </div>
      {kittens.length === 0 && <p>{labels.empty}</p>}
      {error && !target && <p className={styles.error} role="alert">{error}</p>}
      <ul className={styles.list} role="list">
        {kittens.map((kitten) => (
          <li key={kitten.id} className={styles.card}>
            <div>
              <h2>{kitten.name}</h2>
              <p>{kitten.published ? labels.live : labels.draft}</p>
            </div>
            <label>
              {admin.fields.status}
              <select
                value={kitten.status}
                disabled={pending}
                onChange={(event) => {
                  const value = statuses.find((status) => status === event.currentTarget.value);
                  if (value) void changeStatus(kitten.id, value);
                }}
              >
                {statuses.map((status) => <option key={status} value={status}>{admin.status[status]}</option>)}
              </select>
            </label>
            <div className={styles.actions}>
              <Link className={styles.secondary} to={`/admin/kittens/${kitten.id}`}>{labels.edit}</Link>
              <button
                type="button"
                className={styles.secondary}
                disabled={pending}
                onClick={() => { setError(undefined); setTarget(kitten); }}
              >
                {deletion.title}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {target && (
        <ConfirmDialog
          question={deletion.confirm({ name: target.name })}
          action={deletion.action}
          pending={pending}
          error={error}
          onCancel={() => { setError(undefined); setTarget(undefined); }}
          onConfirm={() => { void remove(); }}
        />
      )}
    </>
  );
}

function AdminListRoute({
  onStatus,
  onDelete,
  onExpired,
}: {
  onStatus: (id: string, status: Status) => Promise<AdminKitten>;
  onDelete: (id: string) => Promise<void>;
  onExpired: () => void;
}) {
  const { request, retry } = usePublicRequest(listAdminKittens);
  const [edits, setEdits] = useState<Record<string, AdminKitten | null>>({});

  useEffect(() => {
    if (request.state === "error" && isExpired(request.error)) onExpired();
  }, [request, onExpired]);

  if (request.state !== "ready") return <AdminRequestState state={request.state} retry={retry} />;

  const kittens = request.data.flatMap((kitten) => {
    const changed = edits[kitten.id];
    return changed === null ? [] : [changed ?? kitten];
  });

  return (
    <AdminList
      kittens={kittens}
      onStatus={async (id, status) => {
        const updated = await onStatus(id, status);
        setEdits((items) => ({ ...items, [id]: updated }));
      }}
      onDelete={async (id) => {
        await onDelete(id);
        setEdits((items) => ({ ...items, [id]: null }));
      }}
    />
  );
}

function EditKittenRoute({
  onUpdate,
  onUpload,
  onOrder,
  onRemove,
  onExpired,
}: {
  onUpdate: (id: string, edit: Edit) => Promise<AdminKitten>;
  onUpload: (id: string, file: File) => Promise<AdminKitten>;
  onOrder: (id: string, photoIds: string[]) => Promise<AdminKitten>;
  onRemove: (id: string, photoId: string) => Promise<AdminKitten>;
  onExpired: () => void;
}) {
  const { id = "" } = useParams();
  const { request, retry } = usePublicRequest(getAdminKitten, id);
  const [edited, setEdited] = useState<AdminKitten>();

  useEffect(() => {
    if (request.state === "error" && isExpired(request.error)) onExpired();
  }, [request, onExpired]);

  if (request.state !== "ready") return <AdminRequestState state={request.state} retry={retry} />;

  return (
    <KittenEditor
      key={id}
      kitten={edited?.id === id ? edited : request.data}
      photos={{
        onUpload: async (file) => setEdited(await onUpload(id, file)),
        onOrder: async (photoIds) => setEdited(await onOrder(id, photoIds)),
        onRemove: async (photoId) => setEdited(await onRemove(id, photoId)),
      }}
      onSave={async (_fields, edit) => {
        if (edit) setEdited(await onUpdate(id, edit));
      }}
    />
  );
}

export default function AdminApp() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sessionOverride, setSessionOverride] = useState<Session>();
  const [expired, setExpired] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const { request, retry } = usePublicRequest(readSession);
  const session = sessionOverride ?? (request.state === "ready" ? request.data : undefined);

  const screen = !session?.authenticated ? "login"
    : pathname.replace(/\/+$/, "") === "/admin/kittens/new" ? "create"
    : pathname.startsWith("/admin/kittens/") ? "edit" : "list";
  useRouteMetadata(adminMetadata(screen));

  useEffect(() => {
    document.getElementById("admin-main")?.focus({ preventScroll: true });
  }, [pathname]);

  function expire() {
    setExpired(true);
    setSessionOverride(undefined);
    retry();
    void navigate("/admin/login", { replace: true });
  }

  async function withSession<T>(run: (csrfToken: string) => Promise<T>) {
    if (!session?.authenticated) throw new AdminRequestError("UNAUTHENTICATED");
    try {
      return await run(session.csrfToken);
    } catch (error) {
      if (isExpired(error)) expire();
      throw error;
    }
  }

  async function logout() {
    if (logoutPending) return;
    setLogoutPending(true);
    setLogoutError(false);
    try {
      await withSession(signOut);
      setSessionOverride(undefined);
      retry();
      void navigate("/admin/login", { replace: true });
    } catch (error) {
      if (!isExpired(error)) setLogoutError(true);
    } finally {
      setLogoutPending(false);
    }
  }

  async function create(fields: Fields) {
    const kitten = await withSession((csrfToken) => createAdminKitten(fields, csrfToken));
    await navigate(`/admin/kittens/${kitten.id}`, { replace: true });
  }

  return (
    <div className={styles.shell} lang="ru">
      {session?.authenticated && (
        <header className={styles.header}>
          <Link to="/admin">{admin.kitten.title}</Link>
          <button type="button" className={styles.secondary} disabled={logoutPending} onClick={() => { void logout(); }}>
            {admin.session.signOut}
          </button>
        </header>
      )}
      <main className={styles.main} id="admin-main" tabIndex={-1}>
        {logoutError && <p role="alert" className={styles.error}>{admin.request.error}</p>}
        {!session ? (
          <AdminRequestState state={request.state === "error" ? "error" : "loading"} retry={retry} />
        ) : !session.authenticated ? (
          <Routes>
            <Route
              path="login"
              element={(
                <Login
                  expired={expired}
                  onLogin={async (login, password) => {
                    try {
                      setSessionOverride(await signIn({ login, password }, session.csrfToken));
                    } catch (error) {
                      if (error instanceof AdminRequestError && error.code === "CSRF") expire();
                      throw error;
                    }
                    setExpired(false);
                    await navigate("/admin", { replace: true });
                  }}
                />
              )}
            />
            <Route path="*" element={<Navigate to="/admin/login" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route
              index
              element={(
                <AdminListRoute
                  onExpired={expire}
                  onStatus={(id, status) => withSession((csrfToken) => updateAdminKitten(id, { status }, csrfToken))}
                  onDelete={(id) => withSession((csrfToken) => deleteAdminKitten(id, csrfToken))}
                />
              )}
            />
            <Route path="login" element={<Navigate to="/admin" replace />} />
            <Route path="kittens/new" element={<KittenEditor onSave={create} />} />
            <Route
              path="kittens/:id"
              element={(
                <EditKittenRoute
                  onExpired={expire}
                  onUpdate={(id, edit) => withSession((csrfToken) => updateAdminKitten(id, edit, csrfToken))}
                  onUpload={(id, file) => withSession((csrfToken) => uploadAdminPhoto(id, file, csrfToken))}
                  onOrder={(id, photoIds) => withSession((csrfToken) => orderAdminPhotos(id, photoIds, csrfToken))}
                  onRemove={(id, photoId) => withSession((csrfToken) => removeAdminPhoto(id, photoId, csrfToken))}
                />
              )}
            />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}
