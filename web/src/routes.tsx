import { useEffect, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { defaultLocale, isLocale, type Locale } from "../../shared/src/locale.js";
import { brandedTitle } from "../../shared/src/messages.js";
import { languageStorageKey, publicNavigation, PublicLayout, usePublicSite } from "./components/PublicLayout.js";
import { contacts } from "./contacts.js";
import { NotFound } from "./pages/NotFound.js";
import styles from "./styles/layout.module.css";

function preferredLocale(): Locale {
  try {
    const saved = localStorage.getItem(languageStorageKey);
    if (isLocale(saved)) return saved;
  } catch {
    // Finnish remains available when storage is disabled.
  }
  return defaultLocale;
}

function HomeRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: `/${preferredLocale()}`, search, hash }} replace />;
}

function LocalizedLayout() {
  const { locale } = useParams();
  if (!isLocale(locale)) return <UnknownRoute />;
  return <PublicLayout locale={locale} contacts={contacts}><Outlet /></PublicLayout>;
}

function UnknownRoute() {
  return (
    <PublicLayout locale={preferredLocale()} contacts={contacts}>
      <MissingPage />
    </PublicLayout>
  );
}

function PageTitle({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return children;
}

function MissingPage() {
  const { messages } = usePublicSite();
  return <PageTitle title={brandedTitle(messages.request.notFound)}><NotFound /></PageTitle>;
}

type PageKey = (typeof publicNavigation)[number][0];

function ShellPage({ page }: { page: PageKey }) {
  const { messages } = usePublicSite();
  const heading = page === "home" ? messages.homeTitle : messages.nav[page];
  const title = page === "home" ? heading : brandedTitle(heading);
  return (
    <PageTitle title={title}>
      <section className={styles.message}><h1>{heading}</h1></section>
    </PageTitle>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route index element={<HomeRedirect />} />
      {import.meta.env.VITE_PAGES === "true" && <Route path="admin/*" element={<UnknownRoute />} />}
      <Route path=":locale" element={<LocalizedLayout />}>
        <Route index element={<ShellPage page="home" />} />
        {publicNavigation
          .filter(([key]) => key !== "home")
          .map(([key, suffix]) => <Route key={key} path={suffix.slice(1)} element={<ShellPage page={key} />} />)}
        <Route path="*" element={<MissingPage />} />
      </Route>
    </Routes>
  );
}


