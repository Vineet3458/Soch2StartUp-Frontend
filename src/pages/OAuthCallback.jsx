import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { errMsg } from "../api/client.js";
import { toast } from "../lib/toast.js";
import { Loader } from "../components/ui.jsx";
import { getSafeRedirect } from "./Auth.jsx";

export default function OAuthCallback() {
  const { user, completeOAuth, refreshUser } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const params = new URLSearchParams(loc.search);
    const error = params.get("error");
    const mode = params.get("mode");
    const linked = params.get("linked");
    const code = params.get("code");
    const from = params.get("from");

    if (error) {
      if (mode === "link" && user) {
        toast.error(error);
        nav("/app/settings", { replace: true });
      } else {
        nav("/login", { replace: true, state: { oauthError: error } });
      }
      return;
    }

    if (linked) {
      const label = linked === "github" ? "GitHub" : "Google";
      Promise.resolve(user ? refreshUser() : null)
        .catch(() => null)
        .finally(() => {
          toast.success(`${label} account connected`);
          nav("/app/settings", { replace: true });
        });
      return;
    }

    if (!code) {
      nav("/login", { replace: true, state: { oauthError: "Missing OAuth authorization code." } });
      return;
    }

    completeOAuth(code)
      .then((data) => {
        const providerLabel = data?.provider === "github" ? "GitHub" : "Google";
        toast.success(data?.isNewUser ? `Welcome to Soch2Startup via ${providerLabel}!` : `Signed in with ${providerLabel}`);
        nav(getSafeRedirect(from || data?.redirectTo), { replace: true });
      })
      .catch((err) => {
        nav("/login", { replace: true, state: { oauthError: errMsg(err) } });
      });
  }, [loc.search, nav, user, completeOAuth, refreshUser]);

  return <Loader text="Completing OAuth sign-in…" />;
}
