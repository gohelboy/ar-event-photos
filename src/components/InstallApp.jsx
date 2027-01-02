import { Download, Share, SquarePlus } from "lucide-react";
import { useState } from "react";
import { isInApp, isIOS } from "../guest/browser.js";
import { askToInstall, isInstalled, useInstallPrompt } from "../install.js";
import Button from "./Button.jsx";
import Sheet from "./Sheet.jsx";

// Sits in the top bar, and only where installing works. iPhones have no install
// button of their own to open, so there it explains the steps.
export default function InstallApp() {
  const prompt = useInstallPrompt();
  const [helpOpen, setHelpOpen] = useState(false);
  const byHand = isIOS && !isInApp;
  if (isInstalled() || (!prompt && !byHand)) return null;
  return (
    <>
      <button
        type="button"
        aria-label="Install the app"
        className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-3.5 text-base font-bold text-enamel transition-opacity hover:opacity-85 max-[359px]:px-0"
        onClick={() => (prompt ? askToInstall() : setHelpOpen(true))}
      >
        <Download size={19} strokeWidth={2.5} aria-hidden="true" />
        <span className="max-[359px]:hidden">Install</span>
      </button>
      <Sheet open={helpOpen} title="Install on this phone" onClose={() => setHelpOpen(false)}>
        <ol className="grid list-decimal gap-4 pl-5 text-lg">
          <li>
            Tap <Share size={22} className="mx-0.5 inline align-[-3px]" aria-hidden="true" /> <strong>Share</strong> in
            your browser. It may be inside the <strong>…</strong> menu.
          </li>
          <li>
            Scroll down and tap <SquarePlus size={22} className="mx-0.5 inline align-[-3px]" aria-hidden="true" />{" "}
            <strong>Add to Home Screen</strong>.
          </li>
          <li>Tap <strong>Add</strong>. Sign in once more when you open it.</li>
        </ol>
        <Button className="mt-6 w-full" onClick={() => setHelpOpen(false)}>Got it</Button>
      </Sheet>
    </>
  );
}
