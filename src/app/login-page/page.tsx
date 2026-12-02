"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { clearRejectedLoginSession, getOrganizerDestination } from "@/lib/organizer-login";
import { getBrandDestination } from "@/lib/brand-login";

export default function LoginPage() {
  const [mode, setMode] = useState<
    "home" | "organizer-login" | "brand-login" | "forgot"
  >("home");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [settingPassword, setSettingPassword] = useState(false);
  const [isInvite, setIsInvite] = useState(false);

  useEffect(() => {
    // Handle invite token from URL hash
    const hash = window.location.hash;
    if (hash.includes("type=invite") || hash.includes("type=recovery")) {
      setIsInvite(true);
      setMode("organizer-login");
      // Extract and set session from hash
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) setIsInvite(true);
      });
    }
  }, []);

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim() || newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setSettingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setError(error.message);
      setSettingPassword(false);
      return;
    }
    // Check role and redirect
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("No signed-in user.");
      const destination = await getOrganizerDestination(user.id);
      if (destination) {
        window.location.href = destination;
      } else if (user.user_metadata?.invited_as === "organizer") {
        window.location.href = "/onboarding";
      } else {
        setError("This account does not have organizer access. Please use brand login.");
      }
    } catch (error) {
      console.error("Could not check account setup:", error);
      setError("Could not check your account. Please try again.");
    }
    setSettingPassword(false);
  };

  const handleOrganizerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setError("Invalid email or password");
      setLoading(false);
      return;
    }
    try {
      const destination = await getOrganizerDestination(authData.user.id);
      if (destination) {
        window.location.href = destination;
        return;
      }
      await clearRejectedLoginSession();
      setError("This account does not have organizer access. Please use brand login or your organizer invitation.");
    } catch (error) {
      console.error("Could not check organizer access:", error);
      try {
        await clearRejectedLoginSession();
      } catch (signOutError) {
        console.error("Could not clear the organizer login session:", signOutError);
        setError("Could not verify organizer access or sign out. Please sign out and try again.");
        setLoading(false);
        return;
      }
      setError("Could not verify organizer access. Please try again.");
    }
    setLoading(false);
  };

  const handleBrandLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      setError("Invalid email or password");
      setLoading(false);
      return;
    }
    try {
      if (!authData.user.email) throw new Error("The signed-in user has no email address.");
      const destination = await getBrandDestination(supabase, authData.user.email);
      if (destination) {
        window.location.href = destination;
        return;
      }
      await clearRejectedLoginSession();
      setError("This account does not have brand access. Please use organizer login or contact your event organizer.");
    } catch (error) {
      console.error("Could not check brand access:", error);
      try {
        await clearRejectedLoginSession();
      } catch (signOutError) {
        console.error("Could not clear the brand login session:", signOutError);
        setError("Could not verify brand access or sign out. Please sign out and try again.");
        setLoading(false);
        return;
      }
      setError("Could not verify brand access. Please try again.");
    }
    setLoading(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: "https://nalpop.com/reset-password",
    });
    setSent(true);
    setLoading(false);
  };

  const inp = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid #e8e2da",
    borderRadius: "10px",
    fontSize: "0.95rem",

    background: "#fff",
    boxSizing: "border-box" as const,
    color: "#1c1714",
    outline: "none",
  };
  const btn = {
    width: "100%",
    padding: "12px",
    background: "#1B3A2D",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    fontSize: "0.95rem",
    cursor: "pointer",

    letterSpacing: "0.03em",
  };

  // Show password setup for invite links
  if (isInvite)
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#f8faf8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",

          padding: "2rem",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#fff",
            borderRadius: "16px",
            padding: "2.5rem",
            border: "1px solid #e4ebe6",
          }}
        >
          <div
            style={{
              fontSize: "1.5rem",
              letterSpacing: "0.15em",
              color: "#1B3A2D",
              marginBottom: "0.5rem",
              textAlign: "center" as const,
            }}
          >
            NALPOP
          </div>
          <h2
            style={{
              fontSize: "1.2rem",
              color: "#1B3A2D",
              fontWeight: "normal",
              marginBottom: "0.5rem",
              textAlign: "center" as const,
            }}
          >
            Create your password
          </h2>
          <p
            style={{
              fontSize: "0.82rem",
              color: "#4a5a52",
              marginBottom: "1.5rem",
              textAlign: "center" as const,
            }}
          >
            Choose a password to secure your Nalpop account.
          </p>
          <form
            onSubmit={handleSetPassword}
            style={{
              display: "flex",
              flexDirection: "column" as const,
              gap: "12px",
            }}
          >
            <input
              type="password"
              placeholder="Choose a password (min 6 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{ ...inp, marginBottom: 0 }}
              autoFocus
            />
            {error && (
              <div style={{ fontSize: "0.82rem", color: "#c0392b" }}>
                {error}
              </div>
            )}
            <button type="submit" disabled={settingPassword} style={btn}>
              {settingPassword ? "Setting up..." : "Create account →"}
            </button>
          </form>
        </div>
      </div>
    );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8faf8",
        display: "flex",
      }}
    >
      {/* Left panel */}
      <div
        style={{
          width: "45%",
          background: "#1B3A2D",
          display: "flex",
          flexDirection: "column" as const,
          justifyContent: "space-between",
          padding: "3rem",
          position: "relative" as const,
          overflow: "hidden",
        }}
      >
        <div style={{ position: "relative" as const, zIndex: 1 }}>
          <a href="/" style={{ textDecoration: "none" }}>
            <div
              style={{
                fontSize: "1.5rem",
                letterSpacing: "0.2em",
                color: "#fff",
              }}
            >
              NALPOP
            </div>
            <div
              style={{
                width: "2rem",
                height: "1px",
                background: "#E8C97A",
                marginTop: "8px",
              }}
            />
          </a>
        </div>
        <div style={{ position: "relative" as const, zIndex: 1 }}>
          <div
            style={{
              fontSize: "2.2rem",
              color: "#fff",
              lineHeight: 1.3,
              fontWeight: "normal",
              marginBottom: "1.5rem",
            }}
          >
            Run your pop-up.
            <br />
            <span style={{ color: "#E8C97A", fontStyle: "italic" }}>
              Not your inbox.
            </span>
          </div>
          <div
            style={{ fontSize: "0.88rem", color: "#ffffff88", lineHeight: 1.8 }}
          >
            Manage brands, inventory, planning and payouts — all in one place.
          </div>
        </div>
        <div
          style={{
            position: "relative" as const,
            zIndex: 1,
            fontSize: "0.72rem",
            color: "#ffffff44",
            letterSpacing: "0.1em",
          }}
        >
          © 2026 NALPOP
        </div>
      </div>

      {/* Right panel */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
        }}
      >
        <div style={{ width: "100%", maxWidth: "400px" }}>
          {mode === "home" && (
            <div>
              <div style={{ marginBottom: "2.5rem" }}>
                <h1
                  style={{
                    fontSize: "1.6rem",
                    color: "#1c1714",
                    fontWeight: "normal",
                    marginBottom: "8px",
                  }}
                >
                  Welcome back
                </h1>
                <p style={{ fontSize: "0.9rem", color: "#4a5a52", margin: 0 }}>
                  Sign in to your Nalpop account.
                </p>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column" as const,
                  gap: "12px",
                }}
              >
                <button
                  onClick={() => {
                    setMode("organizer-login");
                    setError("");
                  }}
                  style={{ ...btn }}
                >
                  Sign in as Organizer
                </button>
                <button
                  onClick={() => {
                    setMode("brand-login");
                    setError("");
                  }}
                  style={{
                    ...btn,
                    background: "#fff",
                    color: "#1B3A2D",
                    border: "1px solid #1B3A2D",
                  }}
                >
                  Sign in as Brand
                </button>
              </div>
              <div
                style={{
                  marginTop: "2rem",
                  padding: "1.25rem",
                  background: "#fff",
                  borderRadius: "12px",
                  border: "1px solid #e4ebe6",
                }}
              >
                <div
                  style={{
                    fontSize: "0.78rem",
                    color: "#4a5a52",
                    marginBottom: "4px",
                  }}
                >
                  New to Nalpop?
                </div>
                <div style={{ fontSize: "0.85rem", color: "#1c1714" }}>
                  Access is by invitation only. Contact your event organizer to
                  get started.
                </div>
              </div>
            </div>
          )}

          {mode === "organizer-login" && (
            <div>
              <button
                onClick={() => {
                  setMode("home");
                  setError("");
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#4a5a52",
                  fontSize: "0.85rem",
                  marginBottom: "1.5rem",
                  padding: 0,
                }}
              >
                ← Back
              </button>
              <div style={{ marginBottom: "2rem" }}>
                <h1
                  style={{
                    fontSize: "1.6rem",
                    color: "#1c1714",
                    fontWeight: "normal",
                    marginBottom: "6px",
                  }}
                >
                  Organizer sign in
                </h1>
                <p style={{ fontSize: "0.88rem", color: "#4a5a52", margin: 0 }}>
                  Welcome back. Enter your credentials below.
                </p>
              </div>
              <form
                onSubmit={handleOrganizerLogin}
                style={{
                  display: "flex",
                  flexDirection: "column" as const,
                  gap: "12px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "#4a5a52",
                      letterSpacing: "0.08em",
                      marginBottom: "5px",
                    }}
                  >
                    EMAIL
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    style={inp}
                  />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "#4a5a52",
                      letterSpacing: "0.08em",
                      marginBottom: "5px",
                    }}
                  >
                    PASSWORD
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    style={inp}
                  />
                </div>
                {error && (
                  <div
                    style={{
                      fontSize: "0.82rem",
                      color: "#c0392b",
                      padding: "8px 12px",
                      background: "#c0392b11",
                      borderRadius: "8px",
                    }}
                  >
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    ...btn,
                    marginTop: "4px",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? "Signing in..." : "Sign in"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "#4a5a52",
                    fontSize: "0.82rem",

                    textAlign: "center" as const,
                  }}
                >
                  Forgot password?
                </button>
              </form>
            </div>
          )}

          {mode === "brand-login" && (
            <div>
              <button
                onClick={() => {
                  setMode("home");
                  setError("");
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#4a5a52",
                  fontSize: "0.85rem",
                  marginBottom: "1.5rem",
                  padding: 0,
                }}
              >
                ← Back
              </button>
              <div style={{ marginBottom: "2rem" }}>
                <h1
                  style={{
                    fontSize: "1.6rem",
                    color: "#1c1714",
                    fontWeight: "normal",
                    marginBottom: "6px",
                  }}
                >
                  Brand sign in
                </h1>
                <p style={{ fontSize: "0.88rem", color: "#4a5a52", margin: 0 }}>
                  Access your brand portal below.
                </p>
              </div>
              <form
                onSubmit={handleBrandLogin}
                style={{
                  display: "flex",
                  flexDirection: "column" as const,
                  gap: "12px",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "#4a5a52",
                      letterSpacing: "0.08em",
                      marginBottom: "5px",
                    }}
                  >
                    EMAIL
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    style={inp}
                  />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "#4a5a52",
                      letterSpacing: "0.08em",
                      marginBottom: "5px",
                    }}
                  >
                    PASSWORD
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    style={inp}
                  />
                </div>
                {error && (
                  <div
                    style={{
                      fontSize: "0.82rem",
                      color: "#c0392b",
                      padding: "8px 12px",
                      background: "#c0392b11",
                      borderRadius: "8px",
                    }}
                  >
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    ...btn,
                    marginTop: "4px",
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading ? "Signing in..." : "Sign in"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "#4a5a52",
                    fontSize: "0.82rem",

                    textAlign: "center" as const,
                  }}
                >
                  Forgot password?
                </button>
              </form>
            </div>
          )}

          {mode === "forgot" && (
            <div>
              <button
                onClick={() => {
                  setMode("home");
                  setError("");
                  setSent(false);
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#4a5a52",
                  fontSize: "0.85rem",
                  marginBottom: "1.5rem",
                  padding: 0,
                }}
              >
                ← Back
              </button>
              <div style={{ marginBottom: "2rem" }}>
                <h1
                  style={{
                    fontSize: "1.6rem",
                    color: "#1c1714",
                    fontWeight: "normal",
                    marginBottom: "6px",
                  }}
                >
                  Reset password
                </h1>
                <p style={{ fontSize: "0.88rem", color: "#4a5a52", margin: 0 }}>
                  Enter your email and we will send you a reset link.
                </p>
              </div>
              {sent ? (
                <div
                  style={{
                    padding: "1.25rem",
                    background: "#4a7c5922",
                    borderRadius: "12px",
                    border: "1px solid #4a7c5944",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.9rem",
                      color: "#4a7c59",
                      marginBottom: "4px",
                    }}
                  >
                    Reset link sent
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "#4a5a52" }}>
                    Check your email for the password reset link.
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleForgotPassword}
                  style={{
                    display: "flex",
                    flexDirection: "column" as const,
                    gap: "12px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: "0.72rem",
                        color: "#4a5a52",
                        letterSpacing: "0.08em",
                        marginBottom: "5px",
                      }}
                    >
                      EMAIL
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      required
                      style={inp}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    style={{ ...btn, opacity: loading ? 0.7 : 1 }}
                  >
                    {loading ? "Sending..." : "Send reset link"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
