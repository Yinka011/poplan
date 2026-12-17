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
};

const ALL_STEPS: Step[] = [
  {
    key: "read_packet",
    title: "Read your welcome packet",
    desc: "Five minutes. It explains what happens next and how to set up your first event.",
    href: "/welcome.html",
    hrefLabel: "Open the packet",
    manual: true,
  },
  {
    key: "watch_video",
    title: "Watch the welcome video",
    desc: "A short hello from Yinka and how Nalpop works.",
    href: WELCOME_VIDEO_URL,
    hrefLabel: "Watch video",
    manual: true,
  },
  {
    key: "book_call",
    title: "Book your 1-hour setup call",
    desc: "We go through every feature and set up your first event together.",
    href: BOOKING_URL,
    hrefLabel: "Book a time",
    manual: true,
  },
  {
    key: "intake",
    title: "Answer your onboarding questions",
    desc: "Ten minutes. Please finish at least 24 hours before your call so we can prepare.",
    form: true,
  },
  {
    key: "created_event",
    title: "Create your first event",
    desc: "Add your event name, city and dates. This is the foundation everything else lives under.",
  },
  {
    key: "turn_on_applications",
    title: "Turn on brand applications",
    desc: "In your event, open Settings, then Event details. Switch on Accept applications and click Save event details. Your event then shows on nalpop.com.",
  },
  {
    key: "added_brand",
    title: "Add a brand",
    desc: "Go into your event dashboard and add your first brand from the Brands tab.",
  },
  {
    key: "sent_invite",
    title: "Send a brand their portal link",
    desc: "From the Brands tab, copy and send the brand their personal portal link so they can upload products, track tasks and message you.",
    manual: true,
  },
  {
    key: "set_venue",
    title: "Set your venue address",
    desc: "From your event dashboard, add the venue address. Brands will see this in their portal.",
  },
  {
    key: "set_spots",
    title: "Set how many spots you have",
    desc: "On your event dashboard, set the total number of brand spots so you can track how many are filled.",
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
            return (
              <div
                key={step.key}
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
                  {step.manual && !done && (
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
            );
          })}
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
