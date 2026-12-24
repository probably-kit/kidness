import { useEffect, useState } from "react";
import {
  adminKittenSchema,
  apiErrorSchema,
  idSchema,
  kittenSchema,
  sessionSchema,
  type Edit,
  type ErrorCode,
  type Fields,
  type Login,
} from "../../shared/src/contracts.js";

type PublicRequest<T> =
  | { state: "loading" }
  | { state: "ready"; data: T }
  | { state: "error"; error: unknown };

async function readPublicJson(path: string, signal: AbortSignal) {
  return fetch(`/api${path}`, { signal, headers: { Accept: "application/json" } });
}

const catalogueSchema = kittenSchema.array();

export async function listPublicKittens(signal: AbortSignal) {
  if (import.meta.env.VITE_PAGES === "true") return [];

  const response = await readPublicJson("/kittens", signal);
  if (!response.ok) throw new Error(`Catalogue request failed: ${response.status}`);
  return catalogueSchema.parse(await response.json());
}

export async function getPublicKitten(signal: AbortSignal, id: string) {
  if (import.meta.env.VITE_PAGES === "true" || !idSchema.safeParse(id).success) return null;

  const response = await readPublicJson(`/kittens/${encodeURIComponent(id)}`, signal);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Kitten request failed: ${response.status}`);
  return kittenSchema.parse(await response.json());
}

export function usePublicRequest<T>(load: (signal: AbortSignal, key: string) => Promise<T>, key = "") {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    attempt: number;
    request: PublicRequest<T>;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal, key).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, attempt, request: { state: "ready", data } });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({ key, attempt, request: { state: "error", error } });
      },
    );
    return () => controller.abort();
  }, [load, key, attempt]);

  const request: PublicRequest<T> = result?.key === key && result.attempt === attempt
    ? result.request
    : { state: "loading" };
  return { request, retry: () => setAttempt((previous) => previous + 1) };
}

export class AdminRequestError extends Error {
  constructor(readonly code: ErrorCode, readonly field?: string) {
    super(code);
  }
}

async function adminRequest(path: string, options: RequestInit = {}, csrfToken?: string) {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (typeof options.body === "string") headers.set("Content-Type", "application/json");
  if (csrfToken) headers.set("X-CSRF-Token", csrfToken);

  const response = await fetch(`/api${path}`, { ...options, headers, cache: "no-store" });
  if (response.ok) return response;

  const details = apiErrorSchema.safeParse(await response.json().catch(() => undefined));
  if (details.success) throw new AdminRequestError(details.data.code, details.data.field);
  if (response.status === 401) throw new AdminRequestError("UNAUTHENTICATED");
  throw new AdminRequestError("INTERNAL");
}

export async function readSession(signal: AbortSignal) {
  return sessionSchema.parse(await (await adminRequest("/session", { signal })).json());
}

export async function signIn(login: Login, csrfToken: string) {
  return sessionSchema.parse(await (await adminRequest(
    "/session", { method: "POST", body: JSON.stringify(login) }, csrfToken,
  )).json());
}

export async function signOut(csrfToken: string) {
  await adminRequest("/session", { method: "DELETE" }, csrfToken);
}

const adminKittenListSchema = adminKittenSchema.array();

export async function listAdminKittens(signal: AbortSignal) {
  return adminKittenListSchema.parse(await (await adminRequest("/admin/kittens", { signal })).json());
}

function adminKittenPath(id: string) {
  return `/admin/kittens/${encodeURIComponent(id)}`;
}

export async function getAdminKitten(signal: AbortSignal, id: string) {
  return adminKittenSchema.parse(await (await adminRequest(adminKittenPath(id), { signal })).json());
}

export async function createAdminKitten(fields: Fields, csrfToken: string) {
  return adminKittenSchema.parse(await (await adminRequest(
    "/admin/kittens", { method: "POST", body: JSON.stringify(fields) }, csrfToken,
  )).json());
}

export async function updateAdminKitten(id: string, edit: Edit, csrfToken: string) {
  return adminKittenSchema.parse(await (await adminRequest(
    adminKittenPath(id), { method: "PATCH", body: JSON.stringify(edit) }, csrfToken,
  )).json());
}

export async function deleteAdminKitten(id: string, csrfToken: string) {
  await adminRequest(adminKittenPath(id), { method: "DELETE" }, csrfToken);
}

export async function uploadAdminPhoto(kittenId: string, file: File, csrfToken: string) {
  const body = new FormData();
  body.append("photo", file);
  const response = await adminRequest(`${adminKittenPath(kittenId)}/photos`, { method: "POST", body }, csrfToken);
  return adminKittenSchema.parse(await response.json());
}

export async function orderAdminPhotos(kittenId: string, photoIds: string[], csrfToken: string) {
  const response = await adminRequest(
    `${adminKittenPath(kittenId)}/photos/order`,
    { method: "PUT", body: JSON.stringify({ photoIds }) },
    csrfToken,
  );
  return adminKittenSchema.parse(await response.json());
}

export async function removeAdminPhoto(kittenId: string, photoId: string, csrfToken: string) {
  const response = await adminRequest(
    `${adminKittenPath(kittenId)}/photos/${encodeURIComponent(photoId)}`, { method: "DELETE" }, csrfToken,
  );
  return adminKittenSchema.parse(await response.json());
}
