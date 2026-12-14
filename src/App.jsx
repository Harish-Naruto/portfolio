import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Analytics from "./components/Analytics";
import Shell from "./components/Shell";
import BootView from "./views/BootView";
import HelpView from "./views/HelpView";
import AboutView from "./views/AboutView";
import NowView from "./views/NowView";
import WorkView from "./views/WorkView";
import ProjectView from "./views/ProjectView";
import StackView from "./views/StackView";
import TimelineView from "./views/TimelineView";
import FaqView from "./views/FaqView";
import ContactView from "./views/ContactView";
import ResumeView from "./views/ResumeView";
import NotFoundView from "./views/NotFoundView";
import LegalView from "./views/LegalView";

/* Only I ever open this one, so it is not worth shipping in the bundle every
   visitor downloads. */
const AdminView = lazy(() => import("./views/AdminView"));

export default function App() {
  return (
    <>
      {/* Reports a page view on every route change. Renders nothing. */}
      <Analytics />

      {/* B10 skip to content, the first thing a keyboard user reaches. */}
      <a
        href="#main"
        className={
          "sr-only focus:not-sr-only focus:fixed focus:left-200 focus:top-200 focus:z-[60] " +
          "focus:rounded-lg focus:bg-accent focus:px-100 focus:py-75 focus:button-sm focus:text-canvas"
        }
      >
        Skip to content
      </a>

      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<BootView />} />
          <Route path="/help" element={<HelpView />} />
          <Route path="/about" element={<AboutView />} />
          <Route path="/now" element={<NowView />} />
          <Route path="/work" element={<WorkView />} />
          <Route path="/projects/:slug" element={<ProjectView />} />
          <Route path="/stack" element={<StackView />} />
          <Route path="/timeline" element={<TimelineView />} />
          <Route path="/faq" element={<FaqView />} />
          <Route path="/contact" element={<ContactView />} />
          <Route path="/resume" element={<ResumeView />} />
          <Route path="/privacy" element={<LegalView kind="privacy" />} />
          <Route path="/terms" element={<LegalView kind="terms" />} />
          <Route path="*" element={<NotFoundView />} />
        </Route>

        {/* Private, and outside the terminal chrome: the dashboard wants the
            whole width. Not linked from anywhere and marked noindex. */}
        <Route
          path="/admin"
          element={
            <div className="mx-auto w-full max-w-[1600px]">
              <Suspense
                fallback={
                  <p className="px-200 py-400 font-mono body-6 text-ink-dim">Loading…</p>
                }
              >
                <AdminView />
              </Suspense>
            </div>
          }
        />
      </Routes>
    </>
  );
}
