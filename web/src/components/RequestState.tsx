import styles from "../styles/layout.module.css";
import { usePublicSite } from "./PublicLayout.js";

export function RequestState({ state, retry }: { state: "loading" | "error"; retry?: () => void }) {
  const { messages } = usePublicSite();

  return (
    <div>
      <p role={state === "loading" ? "status" : "alert"}>{messages.request[state]}</p>
      {state === "error" && retry && (
        <button className={styles.retry} type="button" onClick={retry}>{messages.request.retry}</button>
      )}
    </div>
  );
}
