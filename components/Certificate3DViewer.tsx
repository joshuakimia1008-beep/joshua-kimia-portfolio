"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Certificate3DCanvas = dynamic(() => import("./Certificate3DCanvas"), {
  ssr: false,
  loading: () => (
    <div className="cert-3d-loading" aria-live="polite">
      <div className="cert-3d-spinner" />
      <span>Loading 3D certificate…</span>
    </div>
  ),
});

function hasWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

function isPdfUrl(url: string): boolean {
  return /\.pdf(\?|#|$)/i.test(url);
}

export default function Certificate3DViewer({
  imageUrl,
  title,
  issuer,
}: {
  imageUrl: string | null;
  title: string;
  issuer: string;
}) {
  const [webglAvailable, setWebglAvailable] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [resetSignal, setResetSignal] = useState<number>(0);

  useEffect(() => {
    setWebglAvailable(hasWebGLSupport());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  if (!imageUrl) {
    return (
      <div className="cert-3d-empty">
        <p>No certificate file has been uploaded for this credential yet.</p>
      </div>
    );
  }

  if (isPdfUrl(imageUrl)) {
    return (
      <div className="cert-pdf-wrap">
        <iframe
          src={imageUrl}
          title={`${title} — ${issuer}`}
          className="cert-pdf-frame"
        />
        <div className="cert-3d-controls">
          <span className="cert-3d-hint">Original PDF document</span>
          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="cert-3d-reset"
          >
            Open PDF ↗
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="cert-3d-stage">
      {webglAvailable ? (
        <>
          <Certificate3DCanvas
            imageUrl={imageUrl}
            title={title}
            issuer={issuer}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
            onWebGLError={() => setWebglAvailable(false)}
          />
          <div className="cert-3d-controls">
            <span className="cert-3d-hint">
              Drag to rotate · Arrow keys supported
            </span>
            <button
              type="button"
              className="cert-3d-reset"
              onClick={() => setResetSignal((prev) => prev + 1)}
            >
              Reset view
            </button>
          </div>
        </>
      ) : (
        <div className="cert-3d-fallback">
          <img
            src={imageUrl}
            alt={`${title} issued by ${issuer}`}
            className="cert-3d-fallback-img"
          />
        </div>
      )}
    </div>
  );
}
