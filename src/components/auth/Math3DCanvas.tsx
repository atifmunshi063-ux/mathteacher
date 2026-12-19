/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * MEC INFINITY LAB — 3D Mathematical Sculpture Canvas
 * 
 * Features:
 * 1. Parametric 3D Infinity Sculpture (Lemniscate of Gerono with 3D altitude depth)
 * 2. Polished metallic gold and glowing emerald glass physical materials
 * 3. Orbiting mathematical formula sprites (Euler's identity, Gaussian integral, Basel problem, etc.)
 * 4. Coordinate point cloud (particles in R^3) & geodesic orbital rings
 * 5. Interactive cursor-responsive lighting and smooth camera parallax
 * 6. Success state radiant particle transition
 * 7. Graceful CSS/SVG fallback via InfinityBackdrop when WebGL is unsupported or reduced motion is active
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { InfinityBackdrop } from './InfinityBackdrop';

interface Math3DCanvasProps {
  reducedMotion?: boolean;
  isSuccess?: boolean;
}

// Parametric 3D Infinity Curve (Lemniscate of Gerono with smooth 3D altitude separation)
class Infinity3DCurve extends THREE.Curve<THREE.Vector3> {
  scale: number;
  zScale: number;

  constructor(scale = 3.8, zScale = 1.0) {
    super();
    this.scale = scale;
    this.zScale = zScale;
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const point = optionalTarget;
    const theta = t * Math.PI * 2;

    // x = a * cos(theta)
    // y = (a/2) * sin(2 * theta)
    // z = b * sin(theta) - gives elevation so loops weave over and under cleanly
    const x = this.scale * Math.cos(theta);
    const y = (this.scale * 0.52) * Math.sin(2 * theta);
    const z = this.zScale * Math.sin(theta);

    return point.set(x, y, z);
  }
}

// Helper to create sharp mathematical formula canvas sprites in WebGL
function createFormulaSprite(formulaText: string, accentColor = '#f5b942'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Pill container background
    ctx.beginPath();
    ctx.roundRect(16, 16, canvas.width - 32, canvas.height - 32, 40);
    ctx.fillStyle = 'rgba(3, 7, 18, 0.72)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    // Subtle inner glow
    ctx.shadowColor = accentColor;
    ctx.shadowBlur = 12;

    // Mathematical formula text
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 38px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formulaText, canvas.width / 2, canvas.height / 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

export const Math3DCanvas: React.FC<Math3DCanvasProps> = ({
  reducedMotion: manualReducedMotion,
  isSuccess = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglSupported, setWebglSupported] = useState(true);
  const [isReducedMotion, setIsReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches || Boolean(manualReducedMotion));

    const handler = (e: MediaQueryListEvent) => {
      setIsReducedMotion(e.matches || Boolean(manualReducedMotion));
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [manualReducedMotion]);

  useEffect(() => {
    // Check WebGL availability
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglSupported(false);
        return;
      }
    } catch {
      setWebglSupported(false);
      return;
    }

    if (isReducedMotion) return;

    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // --- Scene & Camera ---
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030712, 0.022);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 14);

    // --- High-Performance WebGL Renderer ---
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch (e) {
      console.warn('WebGL init error, falling back to CSS:', e);
      setWebglSupported(false);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.domElement.style.pointerEvents = 'none';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);

    // Key warm golden light
    const keyLight = new THREE.DirectionalLight(0xf59e0b, 2.8);
    keyLight.position.set(7, 6, 7);
    scene.add(keyLight);

    // Cool emerald fill light
    const fillLight = new THREE.DirectionalLight(0x10b981, 2.2);
    fillLight.position.set(-8, -4, 5);
    scene.add(fillLight);

    // Subtle cyan backlight for rim reflections
    const rimLight = new THREE.DirectionalLight(0x06b6d4, 1.4);
    rimLight.position.set(0, -6, -5);
    scene.add(rimLight);

    // Interactive mouse cursor point light
    const cursorLight = new THREE.PointLight(0xfde68a, 2.2, 18);
    cursorLight.position.set(0, 0, 5);
    scene.add(cursorLight);

    // --- Root Group ---
    const rootGroup = new THREE.Group();
    // Shift group slightly to the left on desktop so the login card on the right has clear focus
    if (width > 1024) {
      rootGroup.position.x = -1.8;
    }
    scene.add(rootGroup);

    // --- 1. The 3D Infinity Sculpture ---
    const infinityCurve = new Infinity3DCurve(3.8, 1.0);

    // Outer Polished Gold Metallic Tube
    const goldTubeGeo = new THREE.TubeGeometry(infinityCurve, 200, 0.28, 24, true);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5b942,
      metalness: 0.92,
      roughness: 0.16,
      emissive: 0x926615,
      emissiveIntensity: 0.2,
    });
    const infinityMesh = new THREE.Mesh(goldTubeGeo, goldMat);
    rootGroup.add(infinityMesh);

    // Inner Translucent Emerald Core Helix
    const emeraldCoreGeo = new THREE.TubeGeometry(infinityCurve, 160, 0.12, 16, true);
    const emeraldCoreMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.3,
      roughness: 0.15,
      transparent: true,
      opacity: 0.75,
      emissive: 0x059669,
      emissiveIntensity: 0.5,
    });
    const emeraldCoreMesh = new THREE.Mesh(emeraldCoreGeo, emeraldCoreMat);
    rootGroup.add(emeraldCoreMesh);

    // --- 2. Energy Nodes Traveling along Infinity Track ---
    const nodeCount = 4;
    const energyNodes: THREE.Mesh[] = [];
    const nodeGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x10b981,
      emissiveIntensity: 2.5,
      metalness: 0.1,
      roughness: 0.1,
    });

    for (let i = 0; i < nodeCount; i++) {
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      rootGroup.add(node);
      energyNodes.push(node);
    }

    // --- 3. Orbiting Mathematical Equations ---
    const formulas = [
      { text: 'eⁱπ + 1 = 0', radius: 4.8, speed: 0.35, tilt: 0.3, color: '#f5b942' },
      { text: '∫₋∞^∞ e⁻ˣ² dx = √π', radius: 5.4, speed: -0.28, tilt: -0.4, color: '#10b981' },
      { text: '∑ 1/n² = π²/6', radius: 5.0, speed: 0.32, tilt: 0.5, color: '#38bdf8' },
      { text: '∇ × B = μ₀J', radius: 4.6, speed: -0.4, tilt: -0.2, color: '#fbbf24' },
      { text: 'E = mc²', radius: 5.6, speed: 0.25, tilt: 0.35, color: '#34d399' },
      { text: 'a² + b² = c²', radius: 4.2, speed: -0.36, tilt: -0.5, color: '#67e8f9' },
    ];

    interface FormulaItem {
      sprite: THREE.Sprite;
      radius: number;
      speed: number;
      tilt: number;
      phase: number;
    }

    const formulaItems: FormulaItem[] = [];
    formulas.forEach((item, index) => {
      const sprite = createFormulaSprite(item.text, item.color);
      rootGroup.add(sprite);
      formulaItems.push({
        sprite,
        radius: item.radius,
        speed: item.speed,
        tilt: item.tilt,
        phase: (index / formulas.length) * Math.PI * 2,
      });
    });

    // --- 4. Orbiting Geodesic Coordinate Rings ---
    const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.25 });
    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.2 });

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.02, 16, 120), ringMat1);
    ring1.rotation.x = Math.PI / 3;
    ring1.rotation.y = -Math.PI / 6;
    rootGroup.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.02, 16, 120), ringMat2);
    ring2.rotation.x = -Math.PI / 4;
    ring2.rotation.y = Math.PI / 4;
    rootGroup.add(ring2);

    // --- 5. Coordinate Point Cloud in R^3 (Starfield) ---
    const starCount = 320;
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount * 3; i += 3) {
      starPositions[i] = (Math.random() - 0.5) * 32;
      starPositions[i + 1] = (Math.random() - 0.5) * 22;
      starPositions[i + 2] = (Math.random() - 0.5) * 22;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.07,
      transparent: true,
      opacity: 0.5,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // --- 6. Success State Radiant Particle Burst ---
    const burstCount = 180;
    const burstGeo = new THREE.BufferGeometry();
    const burstPositions = new Float32Array(burstCount * 3);
    const burstVelocities: THREE.Vector3[] = [];
    for (let i = 0; i < burstCount; i++) {
      burstPositions[i * 3] = 0;
      burstPositions[i * 3 + 1] = 0;
      burstPositions[i * 3 + 2] = 0;
      const v = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.5) * 2
      ).normalize().multiplyScalar(0.08 + Math.random() * 0.12);
      burstVelocities.push(v);
    }
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0x34d399,
      size: 0.12,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    const burstParticles = new THREE.Points(burstGeo, burstMat);
    rootGroup.add(burstParticles);

    // --- Mouse Parallax & Dynamic Light Target ---
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // --- Animation Loop ---
    let animId: number;
    const clock = new THREE.Clock();
    let successProgress = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);

      if (document.hidden) return;

      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Smooth mouse damping
      currentMouseX += (targetMouseX - currentMouseX) * 0.05;
      currentMouseY += (targetMouseY - currentMouseY) * 0.05;

      // Cursor follows light in 3D
      cursorLight.position.x = currentMouseX * 6;
      cursorLight.position.y = -currentMouseY * 4;

      // Camera parallax with smooth depth
      camera.position.x = currentMouseX * 1.2;
      camera.position.y = -currentMouseY * 0.9;
      camera.lookAt(0, 0, 0);

      // Rotate and breathe Infinity Sculpture
      const speedMultiplier = isSuccess ? 2.5 : 1.0;
      infinityMesh.rotation.y = elapsed * 0.22 * speedMultiplier;
      infinityMesh.rotation.x = Math.sin(elapsed * 0.3) * 0.15;
      infinityMesh.position.y = Math.sin(elapsed * 0.7) * 0.18;

      emeraldCoreMesh.rotation.copy(infinityMesh.rotation);
      emeraldCoreMesh.position.copy(infinityMesh.position);

      // Pulsing material emissive breathing
      goldMat.emissiveIntensity = 0.18 + Math.sin(elapsed * 1.4) * 0.08;
      emeraldCoreMat.emissiveIntensity = 0.4 + Math.sin(elapsed * 1.8) * 0.15;

      // Animate energy nodes along the infinity curve
      energyNodes.forEach((node, i) => {
        const offset = i / nodeCount;
        const curveT = (elapsed * 0.09 * speedMultiplier + offset) % 1;
        const pt = infinityCurve.getPoint(curveT);
        node.position.copy(pt);
      });

      // Animate orbiting mathematical formulas
      formulaItems.forEach((item) => {
        const angle = elapsed * item.speed + item.phase;
        item.sprite.position.x = Math.cos(angle) * item.radius;
        item.sprite.position.z = Math.sin(angle) * item.radius;
        item.sprite.position.y = Math.sin(angle * 2) * item.tilt * item.radius * 0.4 + Math.sin(elapsed * 0.8 + item.phase) * 0.2;
      });

      // Rotate coordinate rings
      ring1.rotation.z += 0.003;
      ring2.rotation.z -= 0.0025;

      // Slowly drift starfield
      starField.rotation.y = elapsed * 0.012;

      // Success particle burst animation
      if (isSuccess) {
        successProgress += delta * 1.2;
        burstMat.opacity = Math.max(0, 1 - successProgress * 0.7);
        const posAttr = burstGeo.attributes.position as THREE.BufferAttribute;
        const array = posAttr.array as Float32Array;
        for (let i = 0; i < burstCount; i++) {
          array[i * 3] += burstVelocities[i].x;
          array[i * 3 + 1] += burstVelocities[i].y;
          array[i * 3 + 2] += burstVelocities[i].z;
        }
        posAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    // --- Responsive Resize Handler ---
    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);

      if (width > 1024) {
        rootGroup.position.x = -1.8;
      } else {
        rootGroup.position.x = 0;
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
      goldTubeGeo.dispose();
      goldMat.dispose();
      emeraldCoreGeo.dispose();
      emeraldCoreMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      ringMat1.dispose();
      ringMat2.dispose();
      starGeo.dispose();
      starMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
    };
  }, [isReducedMotion, isSuccess]);

  if (!webglSupported || isReducedMotion) {
    return <InfinityBackdrop />;
  }

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 overflow-hidden pointer-events-none z-0"
      style={{ opacity: 0.98 }}
      aria-hidden="true"
    />
  );
};

export default Math3DCanvas;
