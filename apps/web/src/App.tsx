import { Link, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { AboutPage } from "./pages/AboutPage";
import { HelpNowPage } from "./pages/HelpNowPage";
import { HomePage } from "./pages/HomePage";
import { ProgramsPage } from "./pages/ProgramsPage";
import { ResultsPage } from "./pages/ResultsPage";
import { ScreenerPage } from "./pages/ScreenerPage";
import { usePageTitle } from "./lib/usePageTitle";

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
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

function NotFound() {
  usePageTitle("Page not found");
  return (
    <div className="space-y-3">
      <h1 className="text-[2rem] font-bold">We can't find that page</h1>
      <p>
        <Link to="/">Go to the home page</Link> or <Link to="/find-help">start finding help</Link>.
      </p>
    </div>
  );
}
