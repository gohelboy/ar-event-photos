import Button, { buttonClass } from "../components/Button.jsx";
import { isInApp, isIOS, realBrowserLink } from "./browser.js";

const PROBLEMS = {
  denied: {
    title: "The camera is blocked",
    steps: isIOS
      ? ["Tap the page menu beside the address bar", "Open Website Settings", "Set Camera to Allow, then try again"]
      : ["Tap the icon beside the address bar", "Open Permissions", "Turn on Camera, then try again"],
  },
  missing: { title: "No camera found", body: "Open this page on a phone with a camera." },
  busy: { title: "The camera is in use", body: "Close other apps that use the camera, then try again." },
  insecure: { title: "This page isn't secure", body: "Phones only allow the camera on https pages. Ask the host for the https link." },
  unsupported: { title: "This browser has no camera access", body: "Open this page in Safari or Chrome." },
  failed: { title: "The camera didn't start", body: "Check your connection, then try again." },
};

export default function CameraHelp({ problem, onRetry, onWatch }) {
  const { title, body, steps } = PROBLEMS[problem];
  return (
    <div className="absolute inset-0 overflow-y-auto bg-enamel text-ink">
      <div role="alert" className="page grid min-h-full max-w-md content-center gap-4 py-10">
        <h1 className="text-4xl">{title}</h1>
        {body ? <p className="text-lg text-soft">{body}</p> : null}
        {steps ? (
          <ol className="grid list-decimal gap-2 pl-6 text-lg">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        ) : null}
        <div className="mt-3 grid gap-2.5">
          {isInApp ? (
            <a className={buttonClass("primary")} href={realBrowserLink()}>Open in {isIOS ? "Safari" : "Chrome"}</a>
          ) : (
            <Button onClick={onRetry}>Try again</Button>
          )}
          <Button variant="secondary" onClick={onWatch}>Watch without the camera</Button>
        </div>
      </div>
    </div>
  );
}
