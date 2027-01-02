import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";
import { signIn } from "../api/events.js";
import BrandMark from "../components/BrandMark.jsx";
import Button, { IconButton } from "../components/Button.jsx";
import InstallApp from "../components/InstallApp.jsx";
import SamplePrints from "./SamplePrints.jsx";

export default function LoginPage({ onSuccess }) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    document.title = "Photu: printed photos that play your video";
  }, []);
  const login = useMutation({ mutationFn: signIn, onSuccess });

  return (
    <div className="page safe-top flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-4">
        <BrandMark />
        <InstallApp />
      </header>
      <main className="my-auto grid items-center gap-x-14 gap-y-8 py-8 lg:grid-cols-[24rem_1fr]">
        <div className="w-full max-w-sm">
          <h1 className="text-5xl">Photos that play</h1>
          <p className="mt-4 text-lg">
            Guests point a phone at a printed photo, and your video plays on it. For weddings, birthdays, Diwali, and
            every other celebration. Guests install nothing.
          </p>
          <form
            className="mt-8 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              login.mutate(password);
            }}
          >
            <label htmlFor="password" className="font-bold">Host password</label>
            <div className="relative">
              <input
                id="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-describedby="login-error"
                className="field pr-14!"
              />
              <IconButton
                label={visible ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-1 -translate-y-1/2 text-[#10312b]"
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </IconButton>
            </div>
            <p id="login-error" role="alert" className="font-bold empty:hidden">{login.error?.message}</p>
            <Button type="submit" disabled={login.isPending}>{login.isPending ? "Signing in…" : "Sign in"}</Button>
          </form>
        </div>
        <SamplePrints className="order-first h-[25dvh] max-lg:short:hidden lg:order-none lg:h-[min(560px,76dvh)]" />
      </main>
    </div>
  );
}
