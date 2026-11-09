import { Routes, Route } from "react-router-dom";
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

/* ---------------------------------------------------------------------------
   The whole site is one shell. Commands resolve to routes and the router
   renders the view underneath the command, so every destination stays a
   shareable URL and the browser's back button keeps working.
   --------------------------------------------------------------------------- */
export default function App() {
  return (
    <>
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
      </Routes>
    </>
  );
}
