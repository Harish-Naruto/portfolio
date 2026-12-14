import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { trackView, trackLeave } from "../lib/analytics";

/* Renders nothing. Lives inside the router so it can watch navigation, and
   reports a view for each route the visitor opens. */
export default function Analytics() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    /* The private dashboard is not a visit. */
    if (pathname.startsWith("/admin")) return;
    trackView(pathname + search);
  }, [pathname, search]);

  useEffect(() => {
    /* pagehide fires where unload does not, notably on iOS. visibilitychange
       catches a tab switched away and never returned to. */
    const onHide = () => trackLeave();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") trackLeave();
    };

    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}
