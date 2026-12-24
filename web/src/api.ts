import { useEffect, useState } from "react";
import { idSchema, kittenSchema } from "../../shared/src/contracts.js";

type PublicRequest<T> =
  | { state: "loading" }
  | { state: "ready"; data: T }
  | { state: "error" };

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
      () => {
        if (!controller.signal.aborted) setResult({ key, attempt, request: { state: "error" } });
      },
    );
    return () => controller.abort();
  }, [load, key, attempt]);

  const request: PublicRequest<T> = result?.key === key && result.attempt === attempt
    ? result.request
    : { state: "loading" };
  return { request, retry: () => setAttempt((previous) => previous + 1) };
}
