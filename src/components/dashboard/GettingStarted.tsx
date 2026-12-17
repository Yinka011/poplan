"use client";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import LoadingView from "@/components/LoadingView";
import GettingStartedSkeleton from "@/components/dashboard/GettingStartedSkeleton";
import OnboardingQuestions from "@/components/dashboard/OnboardingQuestions";

const BOOKING_URL =
  "https://bookings.cloud.microsoft/bookwithme/user/678f24c35a874f6093f909bd0673f41b%40nalpop.com/meetingtype/AdFVaqj2MkW03XakoSxa6Q2?bookingcode=0e0ef585-a7e0-45c9-b412-82e685bce8da&anonymous&ismsaljsauthenabled";
// Add the welcome video link here once it is recorded. The step stays hidden while this is empty.
const WELCOME_VIDEO_URL = "/welcome.html#video";

type Step = {
  key: string;
  title: string;
  desc: string;
  manual?: boolean;
  href?: string;
  hrefLabel?: string;
  form?: boolean;
  group: string;
};

const BEFORE = "BEFORE YOUR CALL";
const ON_CALL = "ON YOUR CALL (WE DO THESE TOGETHER)";

const ALL_STEPS: Step[] = [
  {
    key: "watch_video",
    group: BEFORE,
    title: "Watch the welcome video",
    desc: "A short hello from Yinka. The packet below the video explains what happens next.",
    href: WELCOME_VIDEO_URL,
    hrefLabel: "Watch video",
    manual: true,
  },
  {
    key: "intake",
    group: BEFORE,
    title: "Answer your questions",
    desc: "About five minutes. It helps us prepare, so please finish before you book.",
    form: true,
  },
  {
    key: "book_call",
    group: BEFORE,
    title: "Book your 1-hour setup call",
    desc: "Pick a time at least 24 hours from now, so we can read your answers first.",
    href: BOOKING_URL,
    hrefLabel: "Book a time",
    manual: true,
  },
  {
    key: "created_event",
    group: ON_CALL,
    title: "Create your first event",
    desc: "Name, city and dates. Everything else lives under your event.",
  },
  {
    key: "set_venue",
    group: ON_CALL,
    title: "Add your venue address",
    desc: "Brands see this in their portal.",
  },
  {
    key: "set_spots",
    group: ON_CALL,
    title: "Set how many brand spots you have",
    desc: "So you can track how many are filled.",
  },
  {
    key: "turn_on_applications",
    group: ON_CALL,
    title: "Turn on brand applications",
    desc: "In your event, open Settings, then Event details. Switch on Accept applications and click Save event details. Your event then shows on nalpop.com.",
  },
  {
    key: "added_brand",
    group: ON_CALL,
    title: "Add your first brand",
    desc: "From your event, open the Brands tab and add a brand.",
  },
  {
    key: "sent_invite",
    group: ON_CALL,
    title: "Send a brand their portal link",
    desc: "From the Brands tab, copy and send the brand their link so they can upload products, track tasks and message you.",
    manual: true,
  },
];

const STEPS: Step[] = ALL_STEPS.filter(
  (s) => s.key !== "watch_video" || !!WELCOME_VIDEO_URL,
);

export default function GettingStarted({
  myEventsCount,
  onDismiss,
}: {
  myEventsCount: number;
  onDismiss: () => void;
}) {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [dismissed, setDismissed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [showIntake, setShowIntake] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (dismissed) return;
    let active = true;
    setLoading(true);
    setLoadError("");

    const loadProgress = async () => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user?.email)
          throw new Error("Please sign in to view getting started progress.");
        const { data: profileRes } = await supabase
          .from("profiles")
          .select("getting_started")
          .eq("email", user.email)
          .maybeSingle();

        const checks: Record<string, boolean> = {
          created_event: myEventsCount > 0,
        };
        // New steps: a missing table or a failed lookup just leaves the step open.
        const [intakeRes, appsRes] = await Promise.all([
          supabase
            .from("organizer_intake")
            .select("id")
            .eq("organizer_email", user.email)
            .limit(1),
          supabase
            .from("events")
            .select("slug")
            .eq("organizer_email", user.email)
            .eq("applications_open", true)
            .limit(1),
        ]);
        checks.intake = !intakeRes.error && (intakeRes.data?.length || 0) > 0;
        checks.turn_on_applications =
          !appsRes.error && (appsRes.data?.length || 0) > 0;

        const [progress] = await Promise.all([
          checks.created_event
            ? Promise.all([
                supabase
                  .from("brands")
                  .select("id")
                  .eq("organizer_email", user.email)
                  .limit(1),
                supabase
                  .from("event_settings")
                  .select("venue_address")
                  .eq("organizer_email", user.email)
                  .not("venue_address", "is", null)
                  .limit(1),
                supabase
                  .from("event_settings")
                  .select("spots_to_fill")
                  .eq("organizer_email", user.email)
                  .gt("spots_to_fill", 0)
                  .limit(1),
              ])
            : null,
        ]);
        if (progress) {
          const [brandsRes, venueRes, spotsRes] = progress;
          const error = brandsRes.error || venueRes.error || spotsRes.error;
          if (error) throw error;
          checks.added_brand = (brandsRes.data?.length || 0) > 0;
          checks.set_venue =
            (venueRes.data?.length || 0) > 0 &&
            (venueRes.data?.[0]?.venue_address || "").trim() !== "";
          checks.set_spots = (spotsRes.data?.length || 0) > 0;
        }

        if (!active) return;
        for (const flag of [
          "sent_invite",
          "read_packet",
          "watch_video",
          "book_call",
          "intake",
        ]) {
          if (profileRes?.getting_started?.[flag]) checks[flag] = true;
        }
        if (profileRes?.getting_started?.dismissed) {
          setDismissed(true);
          onDismissRef.current();
          return;
        }
        setCompleted(checks);
      } catch (error) {
        console.error("Failed to load getting started progress:", error);
        if (active)
          setLoadError(
            "Could not load getting started progress. Please try again.",
          );
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadProgress();
    return () => {
      active = false;
    };
  }, [myEventsCount, dismissed, retry]);

  const markStep = async (key: string) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const next = { ...completed, [key]: true };
    setCompleted(next);
    const { data: profile } = await supabase
      .from("profiles")
      .select("getting_started")
      .eq("email", user.email)
      .maybeSingle();
    const existing = profile?.getting_started || {};
    await supabase
      .from("profiles")
      .update({ getting_started: { ...existing, [key]: true } })
      .eq("email", user.email);
  };

  const handleDismiss = async () => {
    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("getting_started")
        .eq("email", user.email)
        .maybeSingle();
      const existing = profile?.getting_started || {};
      await supabase
        .from("profiles")
        .update({ getting_started: { ...existing, dismissed: true } })
        .eq("email", user.email);
    }
    setDismissed(true);
    onDismiss();
    setSaving(false);
  };

  if (dismissed) return null;

  const completedCount = STEPS.filter((s) => completed[s.key]).length;
  const allDone = completedCount === STEPS.length;
  const progress = Math.round((completedCount / STEPS.length) * 100);

  return (
    <LoadingView
      loading={loading}
      error={loadError}
      onRetry={() => setRetry((value) => value + 1)}
      customLoader={<GettingStartedSkeleton />}
    >
      <div
        style={{
          background: "#fff",
          borderRadius: "16px",
          border: "1px solid #e4ebe6",
          marginBottom: "2rem",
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
              GETTING STARTED
            </div>
            <div style={{ fontSize: "1rem", color: "#fff" }}>
              {allDone
                ? "You're all set 🎉"
                : `${completedCount} of ${STEPS.length} steps complete`}
            </div>
          </div>
          <button
            onClick={handleDismiss}
            disabled={saving}
            style={{
              background: "transparent",
              border: "1px solid #ffffff33",
              color: "#ffffff88",
              padding: "4px 12px",
              borderRadius: "6px",
              fontSize: "0.72rem",
              cursor: "pointer",
            }}
          >
            {allDone ? "Dismiss" : "Hide"}
          </button>
        </div>

        <div style={{ height: "3px", background: "#e4ebe6" }}>
          <div
            style={{
              height: "100%",
              background: "#E8C97A",
              width: `${progress}%`,
              transition: "width 0.4s ease",
            }}
          />
        </div>

        <div style={{ padding: "0.5rem 1.5rem 1rem" }}>
          {STEPS.map((step, i) => {
            const done = !!completed[step.key];
            if (done) return null;
            const prevVisible = STEPS.slice(0, i).filter(
              (x) => !completed[x.key],
            );
            const showGroup =
              prevVisible.length === 0 ||
              prevVisible[prevVisible.length - 1].group !== step.group;
            return (
              <div key={step.key}>
                {showGroup && (
                  <div
                    style={{
                      fontSize: "0.65rem",
                      letterSpacing: "0.12em",
                      color: "#8A6D2F",
                      padding: "14px 0 2px",
                    }}
                  >
                    {step.group}
                  </div>
                )}
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  alignItems: "flex-start",
                  padding: "12px 0",
                  borderBottom:
                    i < STEPS.length - 1 ? "1px solid #f0f4f1" : "none",
                  opacity: done ? 0.45 : 1,
                }}
              >
                <div
                  style={{
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    border: `2px solid ${done ? "#4a7c59" : "#e4ebe6"}`,
                    background: done ? "#4a7c59" : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: "2px",
                    transition: "all 0.2s",
                  }}
                >
                  {done && (
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                      <path
                        d="M2 6l3 3 5-5"
                        stroke="#fff"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: "0.88rem",
                      color: "#1B3A2D",
                      marginBottom: "3px",
                      textDecoration: done ? "line-through" : "none",
                    }}
                  >
                    {step.title}
                  </div>
                  <div
                    style={{
                      fontSize: "0.76rem",
                      color: "#4a5a52",
                      lineHeight: 1.6,
                    }}
                  >
                    {step.desc}
                  </div>
                  {step.href && (
                    <a
                      href={step.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (step.manual) void markStep(step.key);
                      }}
                      style={{
                        display: "inline-block",
                        marginTop: "8px",
                        marginRight: "8px",
                        fontSize: "0.75rem",
                        padding: "5px 14px",
                        background: "#1B3A2D",
                        color: "#E8C97A",
                        borderRadius: "999px",
                        textDecoration: "none",
                      }}
                    >
                      {step.hrefLabel}
                    </a>
                  )}
                  {step.form && (
                    <button
                      onClick={() => setShowIntake(true)}
                      style={{
                        marginTop: "8px",
                        marginRight: "8px",
                        fontSize: "0.75rem",
                        padding: "5px 14px",
                        background: "#1B3A2D",
                        color: "#E8C97A",
                        border: "none",
                        borderRadius: "999px",
                        cursor: "pointer",
                      }}
                    >
                      Answer the questions
                    </button>
                  )}
                  {step.manual && !step.href && !done && (
                    <button
                      onClick={() => markStep(step.key)}
                      style={{
                        marginTop: "6px",
                        fontSize: "0.72rem",
                        padding: "3px 10px",
                        background: "transparent",
                        border: "1px solid #e4ebe6",
                        borderRadius: "6px",
                        cursor: "pointer",
                        color: "#4a5a52",
                      }}
                    >
                      Mark as done
                    </button>
                  )}
                </div>

                {!done && (
                  <div
                    style={{
                      fontSize: "0.65rem",
                      color: "#d4c5b0",
                      flexShrink: 0,
                      marginTop: "3px",
                    }}
                  >
                    {i + 1}/{STEPS.length}
                  </div>
                )}
              </div>
              </div>
            );
          })}
          {completedCount > 0 && (
            <div style={{ marginTop: "10px", borderTop: "1px solid #f0f4f1", paddingTop: "10px" }}>
              <button
                onClick={() => setShowDone((v) => !v)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#4a7c59",
                  fontSize: "0.76rem",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {showDone ? "Hide" : "Show"} completed ({completedCount})
              </button>
              {showDone &&
                STEPS.filter((x) => completed[x.key]).map((x) => (
                  <div
                    key={x.key}
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                      padding: "8px 0",
                      fontSize: "0.8rem",
                      color: "#4a5a52",
                    }}
                  >
                    <span style={{ color: "#4a7c59" }}>✓</span>
                    <span style={{ flex: 1 }}>{x.title}</span>
                    {x.href && (
                      <a
                        href={x.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "#1B3A2D", fontSize: "0.74rem" }}
                      >
                        Open again
                      </a>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
      {showIntake && (
        <OnboardingQuestions
          onClose={() => setShowIntake(false)}
          onSubmitted={() => {
            setShowIntake(false);
            void markStep("intake");
          }}
        />
      )}
    </LoadingView>
  );
}
