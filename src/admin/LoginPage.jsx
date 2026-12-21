import { useState } from "react";
import CreditFooter from "../CreditFooter.jsx";
import { loginAdmin } from "../lib/auth.js";

export default function LoginPage({ onSuccess }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const onSubmit = (event) => {
    event.preventDefault();
    if (!loginAdmin(password)) {
      setError("Wrong password.");
      setPassword("");
      return;
    }
    onSuccess();
  };

  return (
    <main className="guest-page login-page attendee-page">
      <h1>Sign in</h1>
      <p className="lede">Enter the admin password to manage events.</p>
      <form className="login-form" onSubmit={onSubmit}>
        <label>
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button type="submit" className="primary-button" disabled={!password}>
          Sign in
        </button>
      </form>
      <CreditFooter />
    </main>
  );
}
