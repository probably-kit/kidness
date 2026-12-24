import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { defaultLocale, isLocale, locales, type Locale } from "../../shared/src/locale.js";
import { missingMetadata, type Page } from "../../shared/src/metadata.js";
import { browserMetadata, useRouteMetadata } from "./components/RouteMetadata.js";
import { languageStorageKey, PublicLayout, usePublicSite } from "./components/PublicLayout.js";
import { contacts } from "./contacts.js";
import { About } from "./pages/About.js";
import { Breed } from "./pages/Breed.js";
import { Contact } from "./pages/Contact.js";
import { KittenDetail } from "./pages/KittenDetail.js";
import { Kittens } from "./pages/Kittens.js";
import { Home } from "./pages/Home.js";
import { WhyUs } from "./pages/WhyUs.js";
import { NotFound } from "./pages/NotFound.js";

const AdminApp = import.meta.env.VITE_PAGES === "true"
  ? undefined
  : lazy(() => import("./admin/AdminList.js"));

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

function LocalizedLayout({ locale }: { locale: Locale }) {
  return <PublicLayout locale={locale} contacts={contacts}><Outlet /></PublicLayout>;
}

function UnknownRoute() {
  return (
    <PublicLayout locale={preferredLocale()} contacts={contacts}>
      <MissingPage />
    </PublicLayout>
  );
}

function MissingPage() {
  const { locale } = usePublicSite();
  useRouteMetadata(missingMetadata(locale));
  return <NotFound />;
}

function PublicPage({ page, children }: { page: Page; children: ReactNode }) {
  const { locale } = usePublicSite();
  useRouteMetadata(browserMetadata(locale, page));
  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route index element={<HomeRedirect />} />
      <Route
        path="admin/*"
        element={AdminApp ? <Suspense fallback={null}><AdminApp /></Suspense> : <UnknownRoute />}
      />
      {locales.map((locale) => (
        <Route key={locale} path={locale} caseSensitive element={<LocalizedLayout locale={locale} />}>
          <Route index element={<PublicPage page="home"><Home /></PublicPage>} />
          <Route path="about" element={<PublicPage page="about"><About /></PublicPage>} />
          <Route path="kittens" element={<PublicPage page="kittens"><Kittens /></PublicPage>} />
          <Route path="kittens/:id" element={<KittenDetail />} />
          <Route path="breed" element={<PublicPage page="breed"><Breed /></PublicPage>} />
          <Route path="why-us" element={<PublicPage page="whyUs"><WhyUs /></PublicPage>} />
          <Route path="contact" element={<PublicPage page="contact"><Contact /></PublicPage>} />
          <Route path="*" element={<MissingPage />} />
        </Route>
      ))}
      <Route path="*" element={<UnknownRoute />} />
    </Routes>
  );
}
