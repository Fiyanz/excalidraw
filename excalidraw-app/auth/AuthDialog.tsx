import React, { useState } from "react";

import { Dialog } from "@excalidraw/excalidraw/components/Dialog";

import { authClient } from "./authClient";
import { useAuth } from "./AuthContext";

import "./AuthDialog.scss";

type AuthMode = "signin" | "signup";

export const AuthDialog: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, refreshSession } = useAuth();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    if (mode === "signup" && !name.trim()) {
      setError("Display name is required.");
      return;
    }

    setSubmitting(true);
    try {
      const response =
        mode === "signin"
          ? await authClient.signIn.email({
              email: email.trim(),
              password,
            })
          : await authClient.signUp.email({
              name: name.trim(),
              email: email.trim(),
              password,
            });

      if (response.error) {
        setError(response.error.message || "Authentication failed.");
        return;
      }

      await refreshSession();
      closeAuthModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = async (provider: "github" | "google") => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: "/",
      });
      if (result.error) {
        setError(result.error.message || `Failed to sign in with ${provider}.`);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to sign in with ${provider}.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      onCloseRequest={closeAuthModal}
      title={
        mode === "signin" ? "Sign in to Cloud Workspaces" : "Create Account"
      }
      size="small"
      className="auth-dialog"
    >
      <div
        className="auth-dialog__body"
        data-prevent-excalidraw-shortcuts="true"
      >
        <div className="auth-dialog__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signin"}
            className={`auth-dialog__tab ${
              mode === "signin" ? "is-active" : ""
            }`}
            onClick={() => {
              setMode("signin");
              setError(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            className={`auth-dialog__tab ${
              mode === "signup" ? "is-active" : ""
            }`}
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
          >
            Sign Up
          </button>
        </div>

        {error && <div className="auth-dialog__error">{error}</div>}

        <form className="auth-dialog__form" onSubmit={handleSubmit}>
          {mode === "signup" && (
            <label className="auth-dialog__field">
              <span>Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                disabled={submitting}
              />
            </label>
          )}

          <label className="auth-dialog__field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              disabled={submitting}
            />
          </label>

          <label className="auth-dialog__field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete={
                mode === "signin" ? "current-password" : "new-password"
              }
              disabled={submitting}
            />
          </label>

          <button
            type="submit"
            className="auth-dialog__submit"
            disabled={submitting}
          >
            {submitting
              ? "Please wait..."
              : mode === "signin"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>

        <div className="auth-dialog__divider">
          <span>or continue with</span>
        </div>

        <div className="auth-dialog__oauth">
          <button
            type="button"
            className="auth-dialog__oauth-btn"
            onClick={() => handleOAuth("github")}
            disabled={submitting}
          >
            GitHub
          </button>
          <button
            type="button"
            className="auth-dialog__oauth-btn"
            onClick={() => handleOAuth("google")}
            disabled={submitting}
          >
            Google
          </button>
        </div>
      </div>
    </Dialog>
  );
};
