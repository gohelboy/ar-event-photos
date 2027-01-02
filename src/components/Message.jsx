import { Component, useEffect } from "react";
import Button from "./Button.jsx";

// A full-screen message for missing and broken states.
export default function Message({ title, body, children }) {
  useEffect(() => {
    document.title = title;
  }, [title]);
  return (
    <main className="page grid min-h-dvh content-center justify-items-start gap-4">
      <h1 className="text-4xl">{title}</h1>
      {body ? <p className="max-w-[40ch] text-lg text-soft">{body}</p> : null}
      {children}
    </main>
  );
}

// Leaves the page's title alone, so search engines never see "Opening".
export const Opening = () => (
  <p role="status" className="page grid min-h-dvh content-center font-display text-4xl font-extrabold">Opening…</p>
);

export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Message title="Something went wrong" body="Check your connection, then reload the page.">
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </Message>
    );
  }
}
