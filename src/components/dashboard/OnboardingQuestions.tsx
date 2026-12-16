"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

const SUPPORT_EMAIL = "yinkao@nalpop.com";

type Field = { key: string; label: string; long?: boolean };
type Group = { title: string; fields: Field[] };

const GROUPS: Group[] = [
  {
    title: "About you",
    fields: [
      { key: "name_role", label: "Your name and role" },
      { key: "company", label: "Your pop-up or company name" },
      { key: "contact", label: "Email and WhatsApp number" },
      { key: "instagram", label: "Instagram handle" },
      { key: "city", label: "City you run events in" },
    ],
  },
  {
    title: "Your next pop-up",
    fields: [
      {
        key: "planned",
        label: "Do you have a pop-up planned? When is it (date or month)?",
        long: true,
      },
      {
        key: "where",
        label: "Where is it (city and venue, or still deciding)?",
        long: true,
      },
      { key: "brands_wanted", label: "How many brands do you want to take part?" },
      {
        key: "charging",
        label:
          "How do you want to charge brands: participation fee, commission, or both?",
      },
      {
        key: "finding_brands",
        label:
          "How are you finding brands today (DMs, WhatsApp, email, word of mouth)?",
        long: true,
      },
    ],
  },
  {
    title: "Your biggest struggle",
    fields: [
      {
        key: "hardest",
        label: "What is the hardest part of running a pop-up right now?",
        long: true,
      },
      {
        key: "most_time",
        label: "Which step takes up the most of your time?",
        long: true,
      },
      {
        key: "tools",
        label:
          "Which tools do you use today (spreadsheets, Notion, WhatsApp, Square, other)?",
        long: true,
      },
      {
        key: "never_again",
        label:
          "What has gone wrong at a past event that you never want to repeat?",
        long: true,
      },
    ],
  },
  {
    title: "What success looks like",
    fields: [
      {
        key: "success_30",
        label: "If Nalpop worked well for you in 30 days, what would be different?",
        long: true,
      },
      { key: "worries", label: "Anything you are unsure or worried about?", long: true },
      {
        key: "wishlist",
        label: "Anything you want us to build that is not in this packet?",
        long: true,
      },
    ],
  },
];

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  border: "1.5px solid #e2d3a3",
  borderRadius: "10px",
  fontSize: "0.88rem",
  fontFamily: "inherit",
  color: "#1B3A2D",
  background: "#fff",
  boxSizing: "border-box",
};

export default function OnboardingQuestions({
  onClose,
  onSubmitted,
}: {
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const set = (key: string, value: string) =>
    setAnswers((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    setError("");
    const filled = Object.values(answers).some((v) => v.trim());
    if (!filled) {
      setError("Please answer at least a few questions before sending.");
      return;
    }
    setSubmitting(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.email) throw new Error("Please sign in again and retry.");

      const { error: insertError } = await supabase
        .from("organizer_intake")
        .insert({ organizer_email: user.email, answers });
      if (insertError) throw insertError;

      // Notify the Nalpop team (best effort: the answers are already saved).
      const rows = GROUPS.map(
        (g) =>
          `<h3 style="margin:18px 0 6px;color:#8A6D2F">${escapeHtml(g.title)}</h3>` +
          g.fields
            .map(
              (f) =>
                `<p style="margin:0 0 10px"><strong>${escapeHtml(f.label)}</strong><br>${escapeHtml(
                  (answers[f.key] || "").trim() || "-",
                ).replace(/\n/g, "<br>")}</p>`,
            )
            .join(""),
      ).join("");
      try {
        await fetch("/api/send-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: SUPPORT_EMAIL,
            reply_to: user.email,
            subject: `Onboarding answers from ${user.email}`,
            html: `<div style="font-family:Arial,sans-serif;max-width:640px"><p>New organizer onboarding answers from <strong>${escapeHtml(
              user.email,
            )}</strong>.</p>${rows}</div>`,
          }),
        });
        await fetch("/api/send-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: user.email,
            reply_to: SUPPORT_EMAIL,
            subject: "We got your answers",
            html: `<div style="font-family:Arial,sans-serif;max-width:560px"><p>Thank you. We received your onboarding answers and will read them before our call.</p><p>Questions? Reply to this email.</p><p style="color:#8A6D2F">Nalpop</p></div>`,
          }),
        });
      } catch (mailError) {
        console.error("Onboarding email failed:", mailError);
      }

      onSubmitted();
    } catch (e: any) {
      setError(e?.message || "Something went wrong. Please try again.");
    }
    setSubmitting(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(20,41,31,0.6)",
        zIndex: 1000,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        overflowY: "auto",
        padding: "2rem 1rem",
      }}
    >
      <div
        style={{
          background: "#FAF6EC",
          borderRadius: "16px",
          maxWidth: "640px",
          width: "100%",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            background: "#1B3A2D",
            padding: "1.25rem 1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div
              style={{
                fontSize: "0.65rem",
                color: "#E8C97A",
                letterSpacing: "0.12em",
                marginBottom: "4px",
              }}
            >
              BEFORE OUR SETUP CALL
            </div>
            <div style={{ color: "#fff", fontSize: "1.2rem" }}>
              Tell us about you
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "transparent",
              border: "1px solid #ffffff33",
              color: "#ffffffaa",
              padding: "4px 12px",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: "1.25rem 1.5rem 1.5rem" }}>
          <p style={{ fontSize: "0.85rem", color: "#4a5a52", marginTop: 0 }}>
            Ten minutes, short answers are fine. Please send this at least 24
            hours before your call.
          </p>
          {GROUPS.map((g) => (
            <div key={g.title}>
              <div
                style={{
                  fontSize: "0.7rem",
                  color: "#8A6D2F",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  margin: "20px 0 8px",
                  fontWeight: 600,
                }}
              >
                {g.title}
              </div>
              {g.fields.map((f) => (
                <div key={f.key} style={{ marginBottom: "12px" }}>
                  <label
                    htmlFor={`oq-${f.key}`}
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      color: "#1B3A2D",
                      marginBottom: "5px",
                    }}
                  >
                    {f.label}
                  </label>
                  {f.long ? (
                    <textarea
                      id={`oq-${f.key}`}
                      rows={3}
                      value={answers[f.key] || ""}
                      onChange={(e) => set(f.key, e.target.value)}
                      style={{ ...inputStyle, resize: "vertical" }}
                    />
                  ) : (
                    <input
                      id={`oq-${f.key}`}
                      value={answers[f.key] || ""}
                      onChange={(e) => set(f.key, e.target.value)}
                      style={inputStyle}
                    />
                  )}
                </div>
              ))}
            </div>
          ))}
          {error && (
            <div
              style={{
                color: "#c0392b",
                fontSize: "0.82rem",
                margin: "8px 0",
              }}
            >
              {error}
            </div>
          )}
          <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
            <button
              onClick={submit}
              disabled={submitting}
              style={{
                background: "#1B3A2D",
                color: "#E8C97A",
                border: "none",
                borderRadius: "999px",
                padding: "11px 26px",
                fontSize: "0.85rem",
                cursor: submitting ? "default" : "pointer",
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? "Sending…" : "Send my answers"}
            </button>
            <button
              onClick={onClose}
              style={{
                background: "transparent",
                border: "1px solid #e2d3a3",
                borderRadius: "999px",
                padding: "11px 22px",
                fontSize: "0.85rem",
                cursor: "pointer",
                color: "#4a5a52",
              }}
            >
              Not yet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
