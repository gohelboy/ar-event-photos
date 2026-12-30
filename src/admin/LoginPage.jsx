import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import BrandMark from "../components/BrandMark.jsx";
import Button from "../components/Button.jsx";
import CreditFooter from "../components/CreditFooter.jsx";
import { loginAdmin } from "../api/auth.js";
import { setPageMeta } from "../lib/seo.js";

export default function LoginPage({ onSuccess }) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const login = useMutation({
    mutationFn: loginAdmin,
    onSuccess,
    onError: () => setPassword(""),
  });

  useEffect(() => {
    setPageMeta({
      title: "Sign in · AR Photo Magnet",
      description:
        "Sign in to create event photo magnets, upload photos and a video, and share a guest QR code.",
      robots: "noindex,nofollow",
      path: "/",
    });
  }, []);

  const onSubmit = (event) => {
    event.preventDefault();
    if (!password || login.isPending) return;
    login.mutate(password);
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
      <a className="skip-link" href="#login-form">
        Skip to sign in
      </a>
      <section className="relative hidden overflow-hidden bg-ink px-12 py-12 text-paper lg:flex lg:flex-col">
        <BrandMark light />
        <div className="my-auto max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-copper">
            Event photo magnets
          </p>
          <h1 className="font-display mt-5 text-6xl leading-[0.95]">
            Print the photo.
            <br />
            Play the memory.
          </h1>
          <p className="mt-6 max-w-md text-lg text-paper/75">
            Create an event, upload the photographs and one video, then share a
            QR code. Guests point their camera at any photo and the video plays
            inside it.
          </p>
        </div>
        <p className="text-sm text-paper/55">Admin access only</p>
      </section>

      <section className="flex min-h-dvh flex-col px-4 pt-[calc(20px+env(safe-area-inset-top))] pb-[calc(16px+env(safe-area-inset-bottom))] sm:px-12">
        <div className="lg:hidden">
          <BrandMark />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-copper">
            Admin
          </p>
          <h2 className="font-display mt-3 text-4xl">Sign in</h2>
          <p className="mt-3 text-muted">
            Enter the admin password to manage events and share guest QR codes.
          </p>

          <form id="login-form" className="mt-8 grid gap-4" onSubmit={onSubmit}>
            <label className="grid gap-2 text-sm font-medium">
              Password
              <span className="relative">
                <LockKeyhole
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type={visible ? "text" : "password"}
                  name="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  className="min-h-12 w-full rounded-2xl border border-line bg-card py-3 pl-12 pr-12"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full text-muted"
                  onClick={() => setVisible((value) => !value)}
                  aria-label={visible ? "Hide password" : "Show password"}
                >
                  {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </span>
            </label>
            {login.error ? (
              <p className="text-sm text-danger" aria-live="polite">
                {login.error.message}
              </p>
            ) : null}
            <Button
              type="submit"
              className="w-full"
              disabled={!password || login.isPending}
            >
              {login.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </div>
        <CreditFooter />
      </section>
    </main>
  );
}
