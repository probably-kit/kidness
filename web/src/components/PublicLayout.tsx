import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import type { Locale } from "../../../shared/src/locale.js";
import { brand } from "../../../shared/src/messages.js";
import { contacts as defaultContacts, type Contacts } from "../contacts.js";
import { fi } from "../i18n/fi.js";
import { en } from "../i18n/en.js";
import { ru } from "../i18n/ru.js";
import styles from "../styles/layout.module.css";
import { LanguageSwitcher } from "./LanguageSwitcher.js";

export const dictionaries = { fi, en, ru };

export const publicNavigation = [
  ["home", ""],
  ["about", "/about"],
  ["kittens", "/kittens"],
  ["breed", "/breed"],
  ["whyUs", "/why-us"],
  ["contact", "/contact"],
] as const;

const PublicContext = createContext({
  locale: "fi" as Locale,
  messages: fi,
  contacts: defaultContacts,
});

export function usePublicSite() {
  return useContext(PublicContext);
}

export const languageStorageKey = "kidness.language";

export function PublicLayout({
  locale,
  contacts,
  children,
}: {
  locale: Locale;
  contacts: Contacts;
  children: ReactNode;
}) {
  const { pathname, search, hash } = useLocation();
  const messages = dictionaries[locale];
  const currentPath = pathname.replace(/\/+$/, "");
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem(languageStorageKey, locale);
    } catch {
      // The URL still selects the language when storage is disabled.
    }
  }, [locale]);

  useEffect(() => {
    if (previousPath.current !== pathname) {
      mainRef.current?.focus();
      previousPath.current = pathname;
    }
  }, [pathname]);

  return (
    <PublicContext.Provider value={{ locale, messages, contacts }}>
      <div className={styles.shell}>
        <a
          className={styles.skipLink}
          href="#main-content"
          onClick={(event) => {
            event.preventDefault();
            mainRef.current?.focus();
          }}
        >
          {messages.accessibility.skipToContent}
        </a>
        <header className={styles.header}>
          <div className={styles.headerInner}>
            <Link to={`/${locale}`} className={styles.brand}>
              <img
                className={styles.logo}
                src={`${import.meta.env.BASE_URL}images/logo.webp`}
                width={48}
                height={48}
                alt=""
                onError={(event) => { event.currentTarget.hidden = true; }}
              />
              {brand}
            </Link>
            <nav aria-label={messages.accessibility.mainMenu} className={styles.navigationArea}>
              <ul className={styles.navigation}>
                {publicNavigation.map(([key, suffix]) => {
                  const destination = `/${locale}${suffix}`;
                  const active = currentPath === destination || (
                    key === "kittens" && currentPath.startsWith(`${destination}/`)
                  );
                  return (
                    <li key={key}>
                      <Link to={destination} aria-current={active ? "page" : undefined}>
                        {messages.nav[key]}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <LanguageSwitcher current={locale} path={pathname + search + hash} />
          </div>
        </header>
        <main className={styles.main} id="main-content" ref={mainRef} tabIndex={-1}>
          {children}
        </main>
        <footer className={styles.footer}>
          <div className={styles.footerInner}>{brand}</div>
        </footer>
      </div>
    </PublicContext.Provider>
  );
}
