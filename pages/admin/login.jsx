import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { FaArrowRight, FaThLarge, FaLock } from "react-icons/fa";
import { authClient, apiRequest } from "@/lib/recruitment/client";
import BrandLogo from "@/components/admin/BrandLogo";
import PasswordField from "@/components/admin/PasswordField";
import a from "@/styles/Admin.module.css";
import s from "@/styles/Recruitment.module.css";

export default function AdminLogin() {
  const router = useRouter();
  const [mode, setMode] = useState("login"); // "login" | "activate"
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await apiRequest("/api/admin/session", {}, true);
        if (active) router.replace("/admin");
      } catch {
        // Stay on login screen if unauthenticated or unauthorized.
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const submittedEmail = String(values.get("email") || email)
      .trim()
      .toLowerCase();
    const password = String(values.get("password") || "");
    const confirm = String(values.get("confirm") || "");

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const client = authClient();

      if (mode === "activate") {
        if (password.length < 12) {
          throw new Error("Use at least 12 characters for your password.");
        }
        if (password !== confirm) {
          throw new Error("Passwords do not match.");
        }
        const check = await apiRequest(
          `/api/admin/activate?email=${encodeURIComponent(submittedEmail)}`
        );
        if (!check.canActivate) {
          setMode("login");
          throw new Error(
            "This account is already activated or not authorized. Please sign in."
          );
        }
        const signUpRes = await client.signUp.email({
          email: submittedEmail,
          password,
          name: "Administrator",
        });
        if (signUpRes?.error) {
          throw new Error(signUpRes.error.message || "Could not activate account.");
        }
        await apiRequest("/api/admin/session", {}, true);
        await router.replace("/admin");
        return;
      }

      let signInError = null;
      try {
        const signInRes = await client.signIn.email({
          email: submittedEmail,
          password,
        });
        if (signInRes?.error) {
          signInError = signInRes.error;
        }
      } catch (thrown) {
        signInError = thrown?.error || thrown;
      }

      if (signInError) {
        const check = await apiRequest(
          `/api/admin/activate?email=${encodeURIComponent(submittedEmail)}`
        ).catch(() => ({ canActivate: false }));
        if (check.canActivate) {
          setEmail(submittedEmail);
          setMode("activate");
          setMessage(
            "Your admin email was migrated to Neon Auth. Confirm your new password (12+ characters) below to finish activating your account."
          );
          return;
        }
        throw new Error(
          signInError?.message || "Invalid email or password."
        );
      }

      try {
        await apiRequest("/api/admin/session", {}, true);
      } catch (err) {
        await client.signOut().catch(() => {});
        throw err;
      }
      await router.replace("/admin");
    } catch (err) {
      setError(err?.error?.message || err?.message || "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${s.scope} ${a.root} ${a.loginPage}`}>
      <Head>
        <title>Admin login | Anondo Housing Society</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <header className={a.loginHeader}>
        <BrandLogo />
        <span className={a.portalName}>
          <FaThLarge />
          Administration
        </span>
      </header>
      <main className={a.loginMain}>
        <div className={a.loginContent}>
          <FaLock className={a.loginMark} />
          <h1>
            {mode === "activate" ? "Activate admin account" : "Welcome back"}
          </h1>
          <p className={a.loginSubtitle}>Anondo Housing Society</p>
          {error && (
            <p role="alert" className={s.error}>
              {error}
            </p>
          )}
          {message && (
            <p role="status" className={s.notice}>
              {message}
            </p>
          )}
          <form onSubmit={submit} key={mode} className={a.loginForm}>
            <label className={a.field}>
              Email address
              <input
                className={a.input}
                name="email"
                type="email"
                defaultValue={email}
                autoComplete="username"
                required
                disabled={busy}
              />
            </label>
            <PasswordField
              label={
                mode === "activate"
                  ? "New password (12+ characters)"
                  : "Password"
              }
              name="password"
              minLength={mode === "activate" ? 12 : undefined}
              autoComplete={
                mode === "activate" ? "new-password" : "current-password"
              }
              required
              disabled={busy}
            />
            {mode === "activate" && (
              <PasswordField
                label="Confirm new password"
                name="confirm"
                autoComplete="new-password"
                minLength={12}
                required
                disabled={busy}
              />
            )}
            <button className={s.button} disabled={busy}>
              {busy
                ? "Please wait..."
                : mode === "activate"
                ? "Set password & sign in"
                : "Sign in"}
              <FaArrowRight />
            </button>
          </form>
          {mode === "activate" && (
            <button
              type="button"
              className="mt-5 text-sm text-[#0072bc]"
              disabled={busy}
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
            >
              Back to sign in
            </button>
          )}
        </div>
      </main>
      <footer className={a.loginFooter}>
        <Link href="/">Anondo Housing Society</Link> / Administration
      </footer>
    </div>
  );
}
AdminLogin.adminPage = true;
