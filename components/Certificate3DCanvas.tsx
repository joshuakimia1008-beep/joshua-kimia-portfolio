"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Certificate3DCanvas({
  imageUrl,
  title,
  issuer,
  reducedMotion,
  resetSignal,
  onWebGLError,
}: {
  imageUrl: string;
  title: string;
  issuer: string;
  reducedMotion: boolean;
  resetSignal: number;
  onWebGLError: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const targetRotation = useRef({ x: 0.04, y: -0.06 });

  useEffect(() => {
    targetRotation.current = { x: 0.04, y: -0.06 };
  }, [resetSignal]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onWebGLError();
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 500;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.25);
    keyLight.position.set(2.5, 3.2, 4.5);
    scene.add(keyLight);

    const specularLight = new THREE.PointLight(0xffffff, 1.5, 12);
    specularLight.position.set(0.8, 0.8, 3.2);
    scene.add(specularLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.5);
    rimLight.position.set(-3, -1.5, 2.5);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    let paperMesh: THREE.Mesh | null = null;
    let backMesh: THREE.Mesh | null = null;
    let shadowMesh: THREE.Mesh | null = null;
    let activeTexture: THREE.Texture | null = null;
    let disposed = false;

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      imageUrl,
      (texture) => {
        if (disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        activeTexture = texture;

        const img = texture.image as HTMLImageElement | undefined;
        const aspect = img && img.width && img.height ? img.width / img.height : 1.414;
        const baseHeight = 2.6;
        const baseWidth = Math.min(4.0, Math.max(2.0, baseHeight * aspect));
        const actualHeight = baseWidth / aspect;

        const geometry = new THREE.PlaneGeometry(baseWidth, actualHeight, 32, 24);
        const pos = geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 1) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const nx = vx / (baseWidth / 2);
          const ny = vy / (actualHeight / 2);
          const zCurve = Math.sin(nx * Math.PI * 0.5) * 0.045 - ny * ny * 0.018;
          pos.setZ(i, zCurve);
        }
        geometry.computeVertexNormals();

        const frontMaterial = new THREE.MeshPhysicalMaterial({
          map: texture,
          roughness: 0.42,
          metalness: 0.02,
          clearcoat: 0.22,
          clearcoatRoughness: 0.35,
          side: THREE.FrontSide,
        });

        paperMesh = new THREE.Mesh(geometry, frontMaterial);
        group.add(paperMesh);

        const backMaterial = new THREE.MeshStandardMaterial({
          color: 0xf4f1ea,
          roughness: 0.75,
          metalness: 0.0,
          side: THREE.BackSide,
        });
        backMesh = new THREE.Mesh(geometry, backMaterial);
        group.add(backMesh);

        const shadowGeo = new THREE.PlaneGeometry(baseWidth * 1.06, actualHeight * 1.06);
        const shadowMat = new THREE.MeshBasicMaterial({
          color: 0x0b1f3a,
          transparent: true,
          opacity: 0.12,
          depthWrite: false,
        });
        shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
        shadowMesh.position.set(0.06, -0.09, -0.22);
        group.add(shadowMesh);
      },
      undefined,
      () => {
        onWebGLError();
      },
    );

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const dom = renderer.domElement;
    dom.style.touchAction = "none";
    dom.style.cursor = "grab";

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      dom.style.cursor = "grabbing";
      dom.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      specularLight.position.x = nx * 2.8;
      specularLight.position.y = ny * 2.2;

      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      targetRotation.current.y = THREE.MathUtils.clamp(
        targetRotation.current.y + dx * 0.008,
        -0.75,
        0.75,
      );
      targetRotation.current.x = THREE.MathUtils.clamp(
        targetRotation.current.x + dy * 0.008,
        -0.5,
        0.5,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      dom.style.cursor = "grab";
      if (dom.hasPointerCapture(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const step = 0.08;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        targetRotation.current.y = THREE.MathUtils.clamp(targetRotation.current.y - step, -0.75, 0.75);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        targetRotation.current.y = THREE.MathUtils.clamp(targetRotation.current.y + step, -0.75, 0.75);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        targetRotation.current.x = THREE.MathUtils.clamp(targetRotation.current.x - step, -0.5, 0.5);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        targetRotation.current.x = THREE.MathUtils.clamp(targetRotation.current.x + step, -0.5, 0.5);
      }
    };

    dom.tabIndex = 0;
    dom.setAttribute("role", "img");
    dom.setAttribute(
      "aria-label",
      `Interactive 3D certificate for ${title} issued by ${issuer}. Drag or use arrow keys to rotate.`,
    );

    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointercancel", onPointerUp);
    dom.addEventListener("keydown", onKeyDown);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      const idleY = !isDragging && !reducedMotion ? Math.sin(elapsed * 0.65) * 0.03 : 0;
      const idleX = !isDragging && !reducedMotion ? Math.cos(elapsed * 0.5) * 0.015 : 0;

      const damp = reducedMotion ? 0.35 : 0.09;
      group.rotation.y += (targetRotation.current.y + idleY - group.rotation.y) * damp;
      group.rotation.x += (targetRotation.current.x + idleX - group.rotation.x) * damp;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      dom.removeEventListener("keydown", onKeyDown);

      if (paperMesh) {
        paperMesh.geometry.dispose();
        (paperMesh.material as THREE.Material).dispose();
      }
      if (backMesh) {
        (backMesh.material as THREE.Material).dispose();
      }
      if (shadowMesh) {
        shadowMesh.geometry.dispose();
        (shadowMesh.material as THREE.Material).dispose();
      }
      if (activeTexture) {
        activeTexture.dispose();
      }
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [imageUrl, title, issuer, reducedMotion, onWebGLError]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%", minHeight: "420px" }} />;
}
