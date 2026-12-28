"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useUser } from "@/components/useUser";
import { createAccount, signIn, signInDemo, signOut, type Method } from "@/lib/session";

const BLIPS = [
  ["Slack", "12%", "28%"],
  ["Jira", "66%", "16%"],
  ["GitHub", "68%", "68%"],
  ["Email", "18%", "72%"],
];

export default function SignInPage() {
  const router = useRouter();
  const user = useUser();
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [method, setMethod] = useState<Method>("email");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const creating = mode === "create";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const problem = creating ? await createAccount(method, contact, name, password) : await signIn(method, contact, password);
    setBusy(false);
    setError(problem ?? "");
    if (!problem) router.push("/");
  }

  function reset(next: { mode?: "signin" | "create"; method?: Method }) {
    if (next.mode) setMode(next.mode);
    if (next.method) setMethod(next.method);
    setContact("");
    setPassword("");
    setError("");
  }

  return (
    <div className="signin">
      <div className="radar" aria-hidden="true">
        <div className="scope">
          <div className="sweep" />
          {BLIPS.map(([label, left, top], n) => (
            <span key={label} className="blip" style={{ left, top, animationDelay: `${n * 0.7}s` }}>
              {label}
            </span>
          ))}
        </div>
        <p>Four tools. One screen. The decisions that need you.</p>
      </div>

      <section className="card" aria-labelledby="signin-title">
        {user ? (
          <>
            <h1 id="signin-title">Welcome, {user.name}</h1>
            <p>You are signed in.</p>
            <div className="buttons">
              <button className="primary" onClick={() => router.push("/")}>Go to your queue</button>
              <button onClick={signOut}>Sign out</button>
            </div>
          </>
        ) : (
          <>
            <h1 id="signin-title">{creating ? "Create your account" : "Sign in"}</h1>
            <div className="buttons" role="group" aria-label="Sign in with">
              <button aria-pressed={method === "email"} onClick={() => reset({ method: "email" })}>Email</button>
              <button aria-pressed={method === "mobile"} onClick={() => reset({ method: "mobile" })}>Mobile number</button>
            </div>
            <form onSubmit={submit} noValidate>
              {creating && (
                <label>
                  Your name
                  <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              )}
              <label>
                {method === "email" ? "Email address" : "Mobile number"}
                <input
                  key={method}
                  type={method === "email" ? "email" : "tel"}
                  autoComplete={method === "email" ? "email" : "tel"}
                  placeholder={method === "email" ? "you@company.com" : "+91 98765 43210"}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </label>
              <label>
                Password
                <input type={show ? "text" : "password"} autoComplete={creating ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <label className="check">
                <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password
              </label>
              <button className="primary" type="submit" disabled={busy}>
                {busy ? "Please wait…" : creating ? "Create account" : "Sign in"}
              </button>
            </form>
            {error && <p className="error" role="alert">{error}</p>}
            <p>
              {creating ? "Already have an account?" : "New here?"}{" "}
              <button className="link" onClick={() => reset({ mode: creating ? "signin" : "create" })}>
                {creating ? "Sign in" : "Create an account"}
              </button>
            </p>
            <button onClick={() => { signInDemo(); router.push("/"); }}>Use the demo account</button>
            <p className="muted">Demo app: accounts are kept in this browser only. Email addresses and numbers are not verified or sent anywhere. Do not reuse a real password.</p>
          </>
        )}
      </section>
    </div>
  );
}
