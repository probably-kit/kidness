import { useEffect, type ReactNode } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { defaultLocale, isLocale, type Locale } from "../../shared/src/locale.js";
import { brandedTitle } from "../../shared/src/messages.js";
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

function PublicPage({
  page,
  children,
}: {
  page: keyof ReturnType<typeof usePublicSite>["messages"]["nav"];
  children: ReactNode;
}) {
  const { messages } = usePublicSite();
  const title = page === "home" ? messages.homeTitle : brandedTitle(messages.nav[page]);
  return (
    <PageTitle title={title}>
      {children}
    </PageTitle>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route index element={<HomeRedirect />} />
      {import.meta.env.VITE_PAGES === "true" && <Route path="admin/*" element={<UnknownRoute />} />}
      <Route path=":locale" element={<LocalizedLayout />}>
        <Route index element={<PublicPage page="home"><Home /></PublicPage>} />
        <Route path="about" element={<PublicPage page="about"><About /></PublicPage>} />
        <Route path="kittens" element={<PublicPage page="kittens"><Kittens /></PublicPage>} />
        <Route path="kittens/:id" element={<KittenDetail />} />
        <Route path="breed" element={<PublicPage page="breed"><Breed /></PublicPage>} />
        <Route path="why-us" element={<PublicPage page="whyUs"><WhyUs /></PublicPage>} />
        <Route path="contact" element={<PublicPage page="contact"><Contact /></PublicPage>} />
        <Route path="*" element={<MissingPage />} />
      </Route>
    </Routes>
  );
}
