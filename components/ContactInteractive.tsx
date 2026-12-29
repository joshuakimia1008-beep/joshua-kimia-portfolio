"use client";

import { useState, type FormEvent } from "react";
import { X_PROFILE_URL } from "@/lib/socialLinks";
import Reveal from "./Reveal";

type ContactInteractiveProps = {
  email: string;
  githubUrl: string | null;
  linkedinUrl: string | null;
  resumeUrl: string;
  availability: string;
  location: string | null;
};

type FormStatus = {
  type: "success" | "error";
  message: string;
} | null;

export default function ContactInteractive({
  email,
  githubUrl,
  linkedinUrl,
  resumeUrl,
  availability,
  location,
}: ContactInteractiveProps) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<FormStatus>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    const form = e.currentTarget;
    const formData = new FormData(form);

    const payload = {
      name: formData.get("name"),
      email: formData.get("email"),
      message: formData.get("message"),
      website: formData.get("website"),
    };

    setLoading(true);
    setStatus(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Something went wrong.");
      }

      form.reset();

      setStatus({
        type: "success",
        message: "Thanks for reaching out! Your message has been received.",
      });
    } catch (error) {
      setStatus({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to send your message. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="contact" id="contact">
      <div className="wrap">
        <Reveal>
          <h2>Let&apos;s connect</h2>
          <p>
            Have a project, opportunity, or just want to say hello? I&apos;d
            love to hear from you.
          </p>
        </Reveal>

        <Reveal className="contact-grid">
          <div className="c-card">
            <h3>My CV</h3>
            <p>Want to know more about my experience, skills and education?</p>

            <div className="cv-file">
              <div className="icon">PDF</div>

              <div>
                <div className="name">Joshua Kimia — CV</div>
                <div className="sub">PDF Document</div>
              </div>
            </div>

            <div className="cv-btns">
              <a className="btn btn-solid" href={resumeUrl} download>
                Download CV ↓
              </a>

              <a
                className="btn btn-line"
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                View CV →
              </a>
            </div>
          </div>

          <div className="c-card">
            <h3>Get in touch</h3>

            <p>
              I&apos;m always open to learning, collaborating, and connecting
              with people building interesting things.
            </p>

            <p
              className={`availability-pill availability-${availability.toLowerCase()}`}
            >
              <span className="availability-dot" />

              {availability === "AVAILABLE"
                ? "Available for hire"
                : availability === "BUSY"
                  ? "Currently busy"
                  : "Not accepting work"}

              {location ? ` · ${location}` : ""}
            </p>

            <div className="touch-list">
              <a href={`mailto:${email}`}>
                <span className="ic" aria-hidden="true">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    focusable="false"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                {email}
              </a>

              {linkedinUrl && (
                <a href={linkedinUrl} target="_blank" rel="noopener noreferrer">
                  <span className="ic" aria-hidden="true">
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      focusable="false"
                    >
                      <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                    </svg>
                  </span>
                  LinkedIn
                </a>
              )}

              <a href={X_PROFILE_URL} target="_blank" rel="noopener noreferrer">
                <span className="ic" aria-hidden="true">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    focusable="false"
                  >
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </span>
                X
              </a>

              {githubUrl && (
                <a href={githubUrl} target="_blank" rel="noopener noreferrer">
                  <span className="ic" aria-hidden="true">
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      focusable="false"
                    >
                      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
                    </svg>
                  </span>
                  GitHub
                </a>
              )}
            </div>
          </div>

          <div className="c-card">
            <h3>Send a message</h3>

            <form onSubmit={handleSubmit}>
              {/* Hidden spam honeypot */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-10000px",
                  width: "1px",
                  height: "1px",
                  overflow: "hidden",
                }}
              >
                <label htmlFor="contact-website">Leave this field empty</label>

                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div className="field">
                <label htmlFor="contact-name">Name</label>

                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  maxLength={120}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="contact-email">Email</label>

                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Your email"
                  maxLength={254}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="contact-message">Message</label>

                <textarea
                  id="contact-message"
                  name="message"
                  placeholder="Your message..."
                  maxLength={5000}
                  required
                />
              </div>

              <button
                className="btn btn-solid"
                type="submit"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Message →"}
              </button>

              {status && (
                <p
                  className="form-status"
                  role="status"
                  aria-live="polite"
                  data-status={status.type}
                >
                  {status.message}
                </p>
              )}
            </form>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
