import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface SumiEStageProps {
  accentHex: string;
  washFilter: string;
}

/**
 * Generates an organic tapered sumi-e petal shape (curved, pointed ends)
 * instead of flat rectangular planes.
 */
function createPetalGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.08, 0.06, 0.16, 0.05, 0.24, 0);
  shape.bezierCurveTo(0.16, -0.05, 0.08, -0.06, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.center();
  return geo;
}

/**
 * Generates a soft circular ink-mist texture on an offscreen 2D canvas
 * for atmospheric depth particles.
 */
function createInkMistTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.9)");
  grad.addColorStop(0.45, "rgba(255, 255, 255, 0.35)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Full-viewport Three.js atmospheric stage:
 * - Organic curved sumi-e petals (MGS3 motif) with depth-based scale & opacity
 * - Soft drifting atmospheric ink-mist dust motes
 * - Precision 3D Peace Walker orbital reticle with fine degree ticks
 * - Smooth pigment interpolation per section & pointer parallax
 */
export function SumiEStage({ accentHex, washFilter }: SumiEStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetColorRef = useRef(new THREE.Color(accentHex));

  useEffect(() => {
    targetColorRef.current.set(accentHex);
  }, [accentHex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === "undefined") return;
    if (
      typeof navigator !== "undefined" &&
      navigator.userAgent.includes("jsdom")
    )
      return;

    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
      if (!gl) return;
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const width = window.innerWidth;
    const height = window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.className = "sumie-stage__canvas";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0c0c0a, 0.042);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 14);

    const liveColor = targetColorRef.current.clone();

    // 1. High-precision 3D Peace Walker orbital reticle with radial degree ticks
    const reticleGroup = new THREE.Group();
    reticleGroup.position.set(3.8, 0.9, -4.2);
    reticleGroup.rotation.set(0.32, -0.38, 0.08);

    function createDashedRing(
      radius: number,
      segments: number,
      color: THREE.Color | number,
      opacity: number
    ) {
      const points: THREE.Vector3[] = [];
      for (let i = 0; i < segments; i++) {
        if (i % 4 === 3) continue;
        const a0 = (i / segments) * Math.PI * 2;
        const a1 = ((i + 0.68) / segments) * Math.PI * 2;
        points.push(
          new THREE.Vector3(Math.cos(a0) * radius, Math.sin(a0) * radius, 0)
        );
        points.push(
          new THREE.Vector3(Math.cos(a1) * radius, Math.sin(a1) * radius, 0)
        );
      }
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
      });
      return { mesh: new THREE.LineSegments(geometry, material), material };
    }

    function createTickRing(
      radius: number,
      count: number,
      color: THREE.Color | number,
      opacity: number
    ) {
      const points: THREE.Vector3[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const len = i % 6 === 0 ? 0.24 : 0.1;
        points.push(
          new THREE.Vector3(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            0
          )
        );
        points.push(
          new THREE.Vector3(
            Math.cos(angle) * (radius + len),
            Math.sin(angle) * (radius + len),
            0
          )
        );
      }
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
      });
      return { mesh: new THREE.LineSegments(geometry, material), material };
    }

    const outerRing = createDashedRing(4.8, 96, liveColor, 0.2);
    const tickRing = createTickRing(4.95, 72, liveColor, 0.14);
    const innerRing = createDashedRing(3.35, 64, 0xede7d9, 0.09);
    reticleGroup.add(outerRing.mesh, tickRing.mesh, innerRing.mesh);
    scene.add(reticleGroup);

    // 2. Organic tapered sumi-e petals (curved geometry, smooth depth fade)
    const petalCount = 46;
    const petalGroup = new THREE.Group();
    const petalGeometry = createPetalGeometry();
    const boneMat = new THREE.MeshBasicMaterial({
      color: 0xede7d9,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    });
    const accentMat = new THREE.MeshBasicMaterial({
      color: liveColor,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });

    interface PetalData {
      mesh: THREE.Mesh;
      speedX: number;
      speedY: number;
      rotX: number;
      rotY: number;
      rotZ: number;
      phase: number;
    }

    const petals: PetalData[] = [];
    for (let i = 0; i < petalCount; i++) {
      const seed = (i + 1) * 1.6180339;
      const rx = (((Math.sin(seed * 12.9898) * 43758.5453) % 1) + 1) % 1;
      const ry = (((Math.sin(seed * 78.233) * 43758.5453) % 1) + 1) % 1;
      const rz = (((Math.sin(seed * 37.719) * 43758.5453) % 1) + 1) % 1;

      const mesh = new THREE.Mesh(
        petalGeometry,
        i % 4 === 0 ? accentMat : boneMat
      );
      mesh.position.set((rx - 0.5) * 23, (ry - 0.5) * 13, (rz - 0.5) * 9 - 2);
      mesh.rotation.set(rx * Math.PI, ry * Math.PI, rz * Math.PI);
      const scale = 0.6 + rz * 1.05;
      mesh.scale.set(scale, scale, 1);
      petalGroup.add(mesh);

      petals.push({
        mesh,
        speedX: 0.0024 + rx * 0.0042,
        speedY: -0.0014 - ry * 0.0028,
        rotX: 0.003 + rz * 0.006,
        rotY: 0.002 + rx * 0.005,
        rotZ: 0.002 + ry * 0.004,
        phase: seed * 6.28,
      });
    }
    scene.add(petalGroup);

    // 3. Soft atmospheric ink-mist dust particles
    const mistCount = 65;
    const mistPositions = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      const s = (i + 11) * 2.137;
      const rx = (((Math.sin(s * 19.19) * 43758.5453) % 1) + 1) % 1;
      const ry = (((Math.sin(s * 47.73) * 43758.5453) % 1) + 1) % 1;
      const rz = (((Math.sin(s * 91.17) * 43758.5453) % 1) + 1) % 1;
      mistPositions[i * 3] = (rx - 0.5) * 24;
      mistPositions[i * 3 + 1] = (ry - 0.5) * 14;
      mistPositions[i * 3 + 2] = (rz - 0.5) * 10 - 3;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(mistPositions, 3)
    );
    const mistTexture = createInkMistTexture();
    const mistMat = new THREE.PointsMaterial({
      color: 0xede7d9,
      map: mistTexture ?? undefined,
      size: 0.18,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    scene.add(mistPoints);

    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };

    function handlePointerMove(event: PointerEvent) {
      targetPointer.x = (event.clientX / window.innerWidth - 0.5) * 2;
      targetPointer.y = (event.clientY / window.innerHeight - 0.5) * 2;
    }

    function handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("resize", handleResize);

    let frameId = 0;
    let tick = 0;

    function renderFrame() {
      tick += 0.01;
      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.04;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.04;

      liveColor.lerp(targetColorRef.current, 0.055);
      outerRing.material.color.copy(liveColor);
      tickRing.material.color.copy(liveColor);
      accentMat.color.copy(liveColor);

      camera.position.x = currentPointer.x * 0.55;
      camera.position.y = -currentPointer.y * 0.36;
      camera.lookAt(0, 0, 0);

      outerRing.mesh.rotation.z += 0.0007;
      tickRing.mesh.rotation.z += 0.0007;
      innerRing.mesh.rotation.z -= 0.0011;
      mistPoints.rotation.y += 0.00025;

      for (const p of petals) {
        p.mesh.position.x += p.speedX + Math.sin(tick + p.phase) * 0.0016;
        p.mesh.position.y += p.speedY + Math.cos(tick * 0.8 + p.phase) * 0.0008;
        p.mesh.rotation.x += p.rotX;
        p.mesh.rotation.y += p.rotY;
        p.mesh.rotation.z += p.rotZ;

        if (p.mesh.position.x > 12) p.mesh.position.x = -12;
        if (p.mesh.position.y < -7) p.mesh.position.y = 7;
      }

      renderer.render(scene, camera);
    }

    if (reducedMotion) {
      renderer.render(scene, camera);
    } else {
      const animate = () => {
        renderFrame();
        frameId = window.requestAnimationFrame(animate);
      };
      frameId = window.requestAnimationFrame(animate);
    }

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      petalGeometry.dispose();
      boneMat.dispose();
      accentMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      mistTexture?.dispose();
      outerRing.mesh.geometry.dispose();
      outerRing.material.dispose();
      tickRing.mesh.geometry.dispose();
      tickRing.material.dispose();
      innerRing.mesh.geometry.dispose();
      innerRing.material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="sumie-stage" aria-hidden="true">
      <div className="sumie-stage__wash" style={{ filter: washFilter }} />
    </div>
  );
}
