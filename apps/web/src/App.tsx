import { Link, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { TRUST_PAGES } from "./data/trustPages";
import { AboutPage } from "./pages/AboutPage";
import { HelpNowPage } from "./pages/HelpNowPage";
import { HomePage } from "./pages/HomePage";
import { ProgramsPage } from "./pages/ProgramsPage";
import { ResultsPage } from "./pages/ResultsPage";
import { ScreenerPage } from "./pages/ScreenerPage";
import { TrustPage, TrustSubPage } from "./pages/TrustPages";
import { usePageTitle } from "./lib/usePageTitle";
import { useT } from "./lib/NavigatorContext";

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/find-help" element={<ScreenerPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/programs" element={<ProgramsPage />} />
        <Route path="/help-now" element={<HelpNowPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/trust" element={<TrustPage />} />
        {/* The key on the page itself, not the one on the route, gives each page its own heading element. Without it
            a screen reader doesn't announce the page that the browser's Back button brings back. */}
        {TRUST_PAGES.map(({ id }) => (
          <Route key={id} path={`/trust/${id}`} element={<TrustSubPage key={id} id={id} />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

function NotFound() {
  const { t } = useT();
  usePageTitle(t.notFound.pageTitle);
  return (
    <div className="space-y-3">
      <h1 className="text-[2rem] font-bold">{t.notFound.title}</h1>
      <p>
        <Link to="/">{t.notFound.home}</Link> {t.notFound.or} <Link to="/find-help">{t.notFound.start}</Link>.
      </p>
    </div>
  );
}
