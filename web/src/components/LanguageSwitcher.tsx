import { useNavigate } from "react-router-dom";
import type { Locale } from "../../../shared/src/locale.js";
import { languageNames } from "../../../shared/src/messages.js";
import styles from "../styles/layout.module.css";
import { usePublicSite } from "./PublicLayout.js";

export function LanguageSwitcher({ current, path }: { current: Locale; path: string }) {
  const navigate = useNavigate();
  const { messages } = usePublicSite();
  const suffix = path.replace(/^\/(fi|en|ru)(?=\/|[?#]|$)/, "");

  return (
    <div className={styles.language}>
      <select
        aria-label={messages.accessibility.language}
        value={current}
        onChange={(event) => {
          void navigate(`/${event.currentTarget.value}${suffix}`);
        }}
      >
        {Object.entries(languageNames).map(([locale, name]) => (
          <option key={locale} value={locale} lang={locale}>{name}</option>
        ))}
      </select>
    </div>
  );
}
