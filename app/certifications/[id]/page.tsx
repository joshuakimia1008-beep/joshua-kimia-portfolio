import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Certificate3DViewer from "@/components/Certificate3DViewer";
import { tablesDB } from "@/lib/appwrite-server";

export const dynamic = "force-dynamic";

const credentialDate = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

type PageProps = {
  params: Promise<{ id: string }>;
};

// Wrapped in React cache() so generateMetadata() and the page share one
// Appwrite request per render.
const fetchCertificate = cache(async function fetchCertificate(id: string) {
  try {
    const row = await tablesDB.getRow({
      databaseId: process.env.APPWRITE_DATABASE_ID!,
      tableId: process.env.APPWRITE_CERTIFICATIONS_TABLE_ID!,
      rowId: id,
    });
    return row;
  } catch {
    return null;
  }
});

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function safeFormatDate(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : credentialDate.format(date);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const cert = await fetchCertificate(id);

  if (!cert) {
    return {
      title: { absolute: "Credential Not Found | Joshua Kimia" },
      description: "The requested credential could not be found.",
      // Do not inherit the homepage canonical for a nonexistent page.
      alternates: { canonical: null },
      robots: {
        index: false,
        follow: false,
        googleBot: { index: false, follow: false },
      },
    };
  }

  const certTitle = cleanText(cert.title) || "Certification";
  const issuer = cleanText(cert.issuer);
  const issued = safeFormatDate(cert.issueDate);
  const imageUrl = safeHttpUrl(cert.imageUrl);
  const canonicalPath = `/certifications/${encodeURIComponent(cert.$id)}`;

  const title = issuer
    ? `${certTitle} — ${issuer} | Joshua Kimia`
    : `${certTitle} | Joshua Kimia`;

  const description = [
    `Joshua Kimia's ${certTitle} certification`,
    issuer ? ` issued by ${issuer}` : "",
    issued ? ` in ${issued}` : "",
    ". View the certificate and verify the credential.",
  ].join("");

  const imageAlt = issuer
    ? `${certTitle} certificate issued by ${issuer} to Joshua Kimia`
    : `${certTitle} certificate awarded to Joshua Kimia`;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      locale: "en_NG",
      siteName: "Joshua Kimia Portfolio",
      url: canonicalPath,
      title,
      description,
      images: imageUrl ? [{ url: imageUrl, alt: imageAlt }] : undefined,
    },
    twitter: {
      card: imageUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: imageUrl ? [{ url: imageUrl, alt: imageAlt }] : undefined,
    },
  };
}

export default async function CertificateDetailPage({ params }: PageProps) {
  const { id } = await params;
  const cert = await fetchCertificate(id);

  if (!cert) {
    return (
      <div className="portfolio-site">
        <Header />
        <main className="cert-detail-page">
          <div className="wrap">
            <div className="cert-not-found">
              <h1>Credential not found</h1>
              <p>
                The requested certificate could not be located or may have been removed.
              </p>
              <Link href="/#certifications" className="cert-back-btn">
                ← Back to Certifications
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const title = String(cert.title);
  const issuer = String(cert.issuer);
  const imageUrl = cert.imageUrl ? String(cert.imageUrl) : null;
  const issueDate = cert.issueDate
    ? credentialDate.format(new Date(String(cert.issueDate)))
    : "";
  const expiryDate = cert.expiryDate
    ? credentialDate.format(new Date(String(cert.expiryDate)))
    : null;
  const credentialUrl =
    cert.credentialUrl && /^https?:\/\//i.test(String(cert.credentialUrl))
      ? String(cert.credentialUrl)
      : null;

  return (
    <div className="portfolio-site">
      <Header />
      <main className="cert-detail-page">
        <div className="wrap">
          <div className="cert-detail-nav">
            <Link href="/#certifications" className="cert-back-link">
              ← Back to Certifications
            </Link>
          </div>

          <div className="cert-detail-grid">
            <section className="cert-detail-viewer" aria-label="Interactive 3D Certificate">
              <Certificate3DViewer
                imageUrl={imageUrl}
                title={title}
                issuer={issuer}
              />
            </section>

            <aside className="cert-detail-meta-card">
              <div className="cert-detail-issuer">{issuer}</div>
              <h1 className="cert-detail-title">{title}</h1>

              <dl className="cert-detail-list">
                {issueDate && (
                  <div className="cert-detail-row">
                    <dt>Issued</dt>
                    <dd>{issueDate}</dd>
                  </div>
                )}
                {expiryDate && (
                  <div className="cert-detail-row">
                    <dt>Expires</dt>
                    <dd>{expiryDate}</dd>
                  </div>
                )}
              </dl>

              <div className="cert-detail-actions">
                {credentialUrl && (
                  <a
                    href={credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cert-verify-btn"
                  >
                    Verify Credential ↗
                  </a>
                )}
                <Link href="/#certifications" className="cert-secondary-btn">
                  Back to Certifications
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
