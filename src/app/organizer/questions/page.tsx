"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import OnboardingQuestions from "@/components/dashboard/OnboardingQuestions";

const BOOKING_URL =
  "https://bookings.cloud.microsoft/bookwithme/user/678f24c35a874f6093f909bd0673f41b%40nalpop.com/meetingtype/AdFVaqj2MkW03XakoSxa6Q2?bookingcode=0e0ef585-a7e0-45c9-b412-82e685bce8da&anonymous&ismsaljsauthenabled";

const wrap: React.CSSProperties = {
  minHeight: "100vh",
  background: "#FAF6EC",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "24px",
  fontFamily: "Jost, system-ui, sans-serif",
};
const card: React.CSSProperties = {
  background: "#fff",
  border: "1px solid #e4ebe6",
  borderRadius: 16,
  padding: "32px 28px",
  maxWidth: 420,
  width: "100%",
  textAlign: "center",
};
const btn: React.CSSProperties = {
  display: "inline-block",
  background: "#1B3A2D",
  color: "#E8C97A",
  border: "none",
  borderRadius: 999,
  padding: "12px 28px",
  fontSize: 15,
  cursor: "pointer",
  textDecoration: "none",
};
const input: React.CSSProperties = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #d8e0da",
  borderRadius: 8,
  fontSize: 15,
  marginBottom: 10,
  boxSizing: "border-box",
};

export default function OrganizerQuestionsPage() {
  const [state, setState] = useState<"loading" | "signin" | "form" | "done">(
    "loading",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setState(data.user ? "form" : "signin");
    });
  }, []);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setState("form");
  };

  if (state === "loading") return <div style={wrap}>Loading…</div>;

  if (state === "signin")
    return (
      <div style={wrap}>
        <form style={card} onSubmit={signIn}>
          <h1 style={{ color: "#1B3A2D", fontSize: 26, margin: "0 0 6px" }}>
            Sign in to answer
          </h1>
          <p style={{ color: "#4a5a52", fontSize: 14, margin: "0 0 18px" }}>
            Use the email and password you created for Nalpop.
          </p>
          <input
            style={input}
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            style={input}
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && (
            <p style={{ color: "#b3261e", fontSize: 13, margin: "0 0 10px" }}>
              {error}
            </p>
          )}
          <button style={btn} type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p style={{ fontSize: 13, marginTop: 16 }}>
            <a href="/login" style={{ color: "#8A6D2F" }}>
              Forgot your password?
            </a>
          </p>
        </form>
      </div>
    );

  if (state === "done")
    return (
      <div style={wrap}>
        <div style={card}>
          <h1 style={{ color: "#1B3A2D", fontSize: 26, margin: "0 0 8px" }}>
            Thank you.
          </h1>
          <p style={{ color: "#4a5a52", fontSize: 15, margin: "0 0 20px" }}>
            We received your answers. Next, pick a time for your 1-hour setup
            call, at least 24 hours from now.
          </p>
          <a
            style={btn}
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Book your setup call
          </a>
          <p style={{ fontSize: 13, marginTop: 18 }}>
            <a href="/organizer/events" style={{ color: "#8A6D2F" }}>
              Go to my dashboard
            </a>
          </p>
        </div>
      </div>
    );

  return (
    <div style={{ background: "#FAF6EC", minHeight: "100vh" }}>
      <OnboardingQuestions
        onClose={() => {
          window.location.href = "/organizer/events";
        }}
        onSubmitted={() => setState("done")}
      />
    </div>
  );
}
