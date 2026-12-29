import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function CertificateLoading() {
  return (
    <div className="portfolio-site">
      <Header />
      <main className="cert-detail-page">
        <div className="wrap">
          <div className="cert-detail-loading">
            <div className="cert-3d-spinner" />
            <p>Loading certificate…</p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
