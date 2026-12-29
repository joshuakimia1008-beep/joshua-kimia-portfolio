import { tablesDB } from "@/lib/appwrite-server";
import {
  X_PROFILE_URL,
  normalizeExternalUrl,
  normalizeLinkedInUrl,
} from "@/lib/socialLinks";

const databaseId = process.env.APPWRITE_DATABASE_ID!;

type Settings = {
  footerVideoUrl?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  contactEmail?: string | null;
};

export default async function Footer() {
  let settings: Settings | null = null;

  try {
    const row = await tablesDB.getRow({
      databaseId,
      tableId: "settings",
      rowId: "singleton",
    });

    settings = row as unknown as Settings;
  } catch (error) {
    const isNotFound =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 404;

    if (!isNotFound) {
      throw error;
    }
  }

  const githubHref = normalizeExternalUrl(settings?.githubUrl);
  const linkedinHref = normalizeLinkedInUrl(settings?.linkedinUrl);

  if (settings?.linkedinUrl?.trim() && !linkedinHref) {
    console.warn("Invalid LinkedIn URL configured in Appwrite settings.");
  }

  return (
    <footer className="footer" id="site-footer">
      {settings?.footerVideoUrl && (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video
          className="footer-video"
          src={settings.footerVideoUrl}
          autoPlay
          loop
          muted
          playsInline
        />
      )}

      <div className="footer-content">
        <div className="footer-cta">
          <div>
            <h2>Let&apos;s build something together</h2>
            <p>Have a project in mind? I&apos;d love to hear about it.</p>
          </div>
          <a href="#contact">Get in touch →</a>
        </div>

        <div className="footer-main">
          <div className="footer-brand">
            <h3>
              Joshua Kimia<span className="dot">.</span>
            </h3>
            <p>Software Engineering Student &amp; Developer</p>
          </div>

          <div className="footer-column">
            <h4>Explore</h4>
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#skills">Skills</a>
            <a href="#work">Projects</a>
            <a href="#experience">Experience</a>
          </div>

          <div className="footer-column">
            <h4>Connect</h4>
            {githubHref && (
              <a
                className="footer-social-link"
                href={githubHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  className="footer-social-icon"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
                GitHub
              </a>
            )}
            {linkedinHref && (
              <a
                className="footer-social-link"
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  className="footer-social-icon"
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                LinkedIn
              </a>
            )}
            <a
              className="footer-social-link"
              href={X_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg
                className="footer-social-icon"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              X
            </a>
            <a
              className="footer-social-link"
              href={`mailto:${settings?.contactEmail || "JoshuaKimia1008@gmail.com"}`}
            >
              <svg
                className="footer-social-icon"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              Email
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <span className="footer-motto">A máa lọ 💪</span>
          <div className="footer-bottom-right">
            <span className="footer-copy">
              © 2026 Joshua Kimia. All rights reserved.
            </span>
            <a href="#site-footer" className="footer-top-link">
              Back to top ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
