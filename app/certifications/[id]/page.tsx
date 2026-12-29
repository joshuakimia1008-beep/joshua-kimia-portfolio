import type { Metadata } from "next";
import Link from "next/link";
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

async function fetchCertificate(id: string) {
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
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const cert = await fetchCertificate(id);
  if (!cert) {
    return { title: "Credential Not Found | Joshua Kimia" };
  }
  return {
    title: `${String(cert.title)} — ${String(cert.issuer)} | Joshua Kimia`,
    description: `Verified credential: ${String(cert.title)} issued by ${String(cert.issuer)}.`,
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
