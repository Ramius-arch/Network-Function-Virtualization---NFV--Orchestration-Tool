import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type SentinelPosture = 'nominal' | 'inspect' | 'failover';

interface HumanoidSentinelProps {
  onPostureChange?: (posture: SentinelPosture) => void;
}

const POSTURE_CONFIG: Record<
  SentinelPosture,
  { label: string; readout: string; hex: number; lightTint: number; coreHex: number }
> = {
  nominal: {
    label: 'Nominal',
    readout: 'Optical lock active',
    hex: 0xf4f8ff,
    lightTint: 0xf6f9ff,
    coreHex: 0xdbeafe,
  },
  inspect: {
    label: 'Deep Inspect',
    readout: 'Packet scan focused',
    hex: 0x3b82f6,
    lightTint: 0xa6cbff,
    coreHex: 0x3b82f6,
  },
  failover: {
    label: 'HA Failover',
    readout: 'Standby path promoted',
    hex: 0xf59e0b,
    lightTint: 0xfde2a8,
    coreHex: 0xf59e0b,
  },
};

const POSTURE_ORDER: SentinelPosture[] = ['nominal', 'inspect', 'failover'];

/**
 * Generates a procedural brushed-metal canvas texture for realistic machined-titanium specular response.
 */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const shade = 116 + Math.floor(((Math.sin(y * 1.7) + Math.cos(y * 4.3)) * 0.5 + 0.5) * 24);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }
    for (let i = 0; i < 420; i++) {
      const y = (i * 53) % size;
      const x = (i * 97) % size;
      const w = 28 + ((i * 19) % 90);
      const bright = i % 2 === 0 ? 158 : 96;
      ctx.fillStyle = `rgba(${bright},${bright},${bright},0.22)`;
      ctx.fillRect(x, y, w, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Generates a subtle technical carbon-weave micro-texture for under-joints and spine flex plates.
 */
function createCarbonWeaveTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#484848';
    ctx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = ((x + y) / step) % 2 === 0;
        ctx.fillStyle = alt ? '#666666' : '#323232';
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/**
 * Generates a soft optical bloom halo texture for the curved micro-OLED eyes behind the glass visor.
 */
function createEyeGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.42)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0.08)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds a high-contrast dark studio cyclorama with crisp overhead & side architectural softbox strips.
 * Yields sharp, hardware-photography reflections instead of flat grey-box reflections.
 */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): {
  pmrem: THREE.PMREMGenerator;
  envTarget: THREE.WebGLRenderTarget;
} {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x040508);

  const stripGeo1 = new THREE.PlaneGeometry(7, 1.4);
  const stripMat1 = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, side: THREE.DoubleSide });
  const topStrip = new THREE.Mesh(stripGeo1, stripMat1);
  topStrip.position.set(0, 6.2, 1.5);
  topStrip.rotation.x = Math.PI / 2;
  envScene.add(topStrip);

  const stripGeo2 = new THREE.PlaneGeometry(1.1, 7.5);
  const stripMat2 = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, side: THREE.DoubleSide });
  const leftRimStrip = new THREE.Mesh(stripGeo2, stripMat2);
  leftRimStrip.position.set(-6.5, 1.8, -1.2);
  leftRimStrip.rotation.y = Math.PI / 2.2;
  envScene.add(leftRimStrip);

  const stripGeo3 = new THREE.PlaneGeometry(0.9, 6.5);
  const stripMat3 = new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.DoubleSide });
  const rightAccentStrip = new THREE.Mesh(stripGeo3, stripMat3);
  rightAccentStrip.position.set(6.5, 1.2, -2.0);
  rightAccentStrip.rotation.y = -Math.PI / 2.3;
  envScene.add(rightAccentStrip);

  const stripGeo4 = new THREE.PlaneGeometry(5.5, 0.8);
  const stripMat4 = new THREE.MeshBasicMaterial({ color: 0x334155, side: THREE.DoubleSide });
  const floorBounce = new THREE.Mesh(stripGeo4, stripMat4);
  floorBounce.position.set(0, -4.5, 2.2);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const envTarget = pmrem.fromScene(envScene, 0.035);

  stripGeo1.dispose();
  stripMat1.dispose();
  stripGeo2.dispose();
  stripMat2.dispose();
  stripGeo3.dispose();
  stripMat3.dispose();
  stripGeo4.dispose();
  stripMat4.dispose();

  return { pmrem, envTarget };
}

const HumanoidSentinel: React.FC<HumanoidSentinelProps> = ({ onPostureChange }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [posture, setPosture] = useState<SentinelPosture>('nominal');
  const [webglSupported] = useState<boolean>(() => {
    try {
      const testCanvas = document.createElement('canvas');
      return Boolean(testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'));
    } catch {
      return false;
    }
  });

  const postureRef = useRef<SentinelPosture>('nominal');
  const nodImpulseRef = useRef<number>(0);

  useEffect(() => {
    postureRef.current = posture;
    nodImpulseRef.current = 1;
  }, [posture]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || !webglSupported) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Custom high-contrast architectural studio environment for sharp brushed-metal & glass reflections
    const { pmrem, envTarget } = createStudioEnvironment(renderer);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.82;

    const width = host.clientWidth || 620;
    const height = host.clientHeight || 560;
    renderer.setSize(width, height, false);

    // Slight telephoto 35mm-equivalent framing for crisp heroic industrial proportions
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 40);
    camera.position.set(0, 0.72, 5.15);
    camera.lookAt(0, 0.56, 0);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const brushedTex = trackTex(createBrushedMetalTexture());
    const carbonTex = trackTex(createCarbonWeaveTexture());
    const eyeGlowTex = trackTex(createEyeGlowTexture());

    // ── Industrial Aerospace Material System ───────────────────────────────
    const titaniumArmorMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x3b4354,
        metalness: 0.82,
        roughness: 0.34,
        roughnessMap: brushedTex,
        bumpMap: brushedTex,
        bumpScale: 0.004,
        clearcoat: 0.28,
        clearcoatRoughness: 0.26,
      }),
    );

    const gunmetalTrimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x222834,
        metalness: 0.78,
        roughness: 0.4,
        roughnessMap: brushedTex,
        bumpMap: brushedTex,
        bumpScale: 0.003,
      }),
    );

    const carbonJointMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x10131a,
        metalness: 0.25,
        roughness: 0.68,
        bumpMap: carbonTex,
        bumpScale: 0.007,
      }),
    );

    const machinedChromeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xcbd5e1,
        metalness: 0.96,
        roughness: 0.14,
      }),
    );

    const visorGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x04060a,
        metalness: 0.12,
        roughness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.015,
        reflectivity: 1.0,
        ior: 1.54,
      }),
    );

    const eyeLeftMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false }));
    const eyeRightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false }));
    const coreLedMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x3b82f6, toneMapped: false }));

    const eyeGlowLeftMat = trackMat(
      new THREE.SpriteMaterial({
        map: eyeGlowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const eyeGlowRightMat = trackMat(
      new THREE.SpriteMaterial({
        map: eyeGlowTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );

    const addMesh = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number] = [0, 0, 0],
      rot: [number, number, number] = [0, 0, 0],
      scale: [number, number, number] = [1, 1, 1],
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      mesh.scale.set(scale[0], scale[1], scale[2]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    // ── Sculpted Multi-Shell Industrial Humanoid Automaton ─────────────────
    const robotRoot = new THREE.Group();
    robotRoot.position.set(0, -0.08, 0);
    scene.add(robotRoot);

    // 1. Sleek Pelvis & Upper Thighs (Athletic Taper)
    const pelvisGroup = new THREE.Group();
    pelvisGroup.position.set(0, -0.22, 0);
    robotRoot.add(pelvisGroup);

    const pelvisCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.01, -0.25),
      new THREE.Vector2(0.12, -0.22),
      new THREE.Vector2(0.24, -0.08),
      new THREE.Vector2(0.258, 0.04),
      new THREE.Vector2(0.235, 0.16),
      new THREE.Vector2(0.195, 0.23),
    ]);
    addMesh(
      pelvisGroup,
      trackGeo(new THREE.LatheGeometry(pelvisCurve.getPoints(20), 40)),
      carbonJointMat,
      [0, 0, 0],
      [0, 0, 0],
      [1.02, 1.0, 0.68],
    );

    // Sculpted titanium hip belt & front pelvic armor plate (clean radial clearance, zero Z-fighting)
    addMesh(
      pelvisGroup,
      trackGeo(new THREE.CylinderGeometry(0.256, 0.244, 0.115, 36)),
      gunmetalTrimMat,
      [0, 0.04, 0],
      [0, 0, 0],
      [1.07, 1.0, 0.76],
    );
    addMesh(
      pelvisGroup,
      trackGeo(new THREE.BoxGeometry(0.145, 0.145, 0.095)),
      titaniumArmorMat,
      [0, -0.025, 0.135],
      [0.16, 0, 0],
    );

    [-1, 1].forEach((side) => {
      // Carbon hip joint + sculpted upper thigh armor sleeve
      addMesh(pelvisGroup, trackGeo(new THREE.SphereGeometry(0.115, 22, 18)), carbonJointMat, [side * 0.17, -0.17, 0]);
      addMesh(
        pelvisGroup,
        trackGeo(new THREE.CylinderGeometry(0.118, 0.095, 0.52, 28)),
        titaniumArmorMat,
        [side * 0.185, -0.45, 0.01],
        [0, 0, side * -0.04],
        [1.0, 1.0, 1.08],
      );
      // Outer thigh panel stripe accent
      addMesh(
        pelvisGroup,
        trackGeo(new THREE.BoxGeometry(0.03, 0.36, 0.09)),
        gunmetalTrimMat,
        [side * 0.29, -0.44, 0.01],
        [0, 0, side * -0.04],
      );
    });

    // 2. Articulated Upper Torso (Layered Carbon Core + Split Titanium Breastplates)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, -0.12, 0);
    robotRoot.add(torsoGroup);

    // Matte-carbon inner ribcage & lumbar column (zero hollow gaps, cleanly recessed inside armor shells)
    const innerCoreCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.18, -0.08),
      new THREE.Vector2(0.205, 0.12),
      new THREE.Vector2(0.245, 0.3),
      new THREE.Vector2(0.34, 0.58),
      new THREE.Vector2(0.355, 0.78),
      new THREE.Vector2(0.255, 0.9),
      new THREE.Vector2(0.145, 0.96),
    ]);
    addMesh(
      torsoGroup,
      trackGeo(new THREE.LatheGeometry(innerCoreCurve.getPoints(24), 44)),
      carbonJointMat,
      [0, 0, 0],
      [0, 0, 0],
      [1.03, 1.0, 0.62],
    );

    // Sleek contoured articulated waist armor bands (tight industrial robotics profile, no protruding bars)
    [0.05, 0.15, 0.25].forEach((y, idx) => {
      const rTop = 0.232 + idx * 0.022;
      const rBot = 0.218 + idx * 0.02;
      addMesh(
        torsoGroup,
        trackGeo(new THREE.CylinderGeometry(rTop, rBot, 0.072, 36)),
        gunmetalTrimMat,
        [0, y, 0.006],
        [0, 0, 0],
        [1.05, 1.0, 0.69],
      );
    });

    // Sculpted Athletic Thoracic Shell (smooth continuous industrial V-taper + collarbone taper)
    const chestOuterCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.255, 0.31),
      new THREE.Vector2(0.325, 0.44),
      new THREE.Vector2(0.415, 0.64),
      new THREE.Vector2(0.435, 0.77),
      new THREE.Vector2(0.335, 0.89),
      new THREE.Vector2(0.185, 0.945),
    ]);
    addMesh(
      torsoGroup,
      trackGeo(new THREE.LatheGeometry(chestOuterCurve.getPoints(32), 52)),
      titaniumArmorMat,
      [0, 0, 0],
      [0, 0, 0],
      [1.08, 1.0, 0.65],
    );

    // Subtle vertical recessed sternum seam line + angled clavicle & side oblique accents
    addMesh(torsoGroup, trackGeo(new THREE.BoxGeometry(0.012, 0.32, 0.024)), carbonJointMat, [0, 0.52, 0.268]);
    [-1, 1].forEach((side) => {
      // Angled gunmetal clavicle rib connecting collar cleanly to shoulder yoke
      addMesh(
        torsoGroup,
        trackGeo(new THREE.CapsuleGeometry(0.024, 0.22, 8, 16)),
        gunmetalTrimMat,
        [side * 0.24, 0.845, 0.095],
        [0.18, side * 0.28, side * 1.24],
      );
      // Side oblique dark-alloy structural ribs framing the lower chest
      addMesh(
        torsoGroup,
        trackGeo(new THREE.CapsuleGeometry(0.044, 0.22, 10, 16)),
        gunmetalTrimMat,
        [side * 0.285, 0.4, 0.02],
        [0, 0, side * -0.26],
        [0.72, 1.0, 1.08],
      );
    });

    // Precision Machined Collar Shroud & Recessed Sternum Telemetry Module
    addMesh(
      torsoGroup,
      trackGeo(new THREE.TorusGeometry(0.182, 0.036, 16, 44)),
      gunmetalTrimMat,
      [0, 0.935, 0.01],
      [Math.PI / 2 + 0.16, 0, 0],
    );
    addMesh(
      torsoGroup,
      trackGeo(new THREE.TorusGeometry(0.165, 0.013, 14, 44)),
      machinedChromeMat,
      [0, 0.956, 0.018],
      [Math.PI / 2 + 0.16, 0, 0],
    );

    // Recessed Optical Telemetry Core on Sternum + real subtle local chest light
    addMesh(torsoGroup, trackGeo(new THREE.BoxGeometry(0.19, 0.068, 0.036)), carbonJointMat, [0, 0.68, 0.262]);
    addMesh(torsoGroup, trackGeo(new THREE.BoxGeometry(0.172, 0.05, 0.02)), machinedChromeMat, [0, 0.68, 0.274]);
    addMesh(torsoGroup, trackGeo(new THREE.BoxGeometry(0.156, 0.034, 0.02)), visorGlassMat, [0, 0.68, 0.278]);
    addMesh(torsoGroup, trackGeo(new THREE.BoxGeometry(0.112, 0.011, 0.012)), coreLedMat, [0, 0.68, 0.29]);

    const coreLight = new THREE.PointLight(0x3b82f6, 1.25, 1.35, 2);
    coreLight.position.set(0, 0.68, 0.39);
    torsoGroup.add(coreLight);

    // Articulated Neck Column + Twin Machined Hydraulic Micro-Struts
    addMesh(
      torsoGroup,
      trackGeo(new THREE.CylinderGeometry(0.092, 0.125, 0.27, 32)),
      carbonJointMat,
      [0, 1.05, -0.012],
    );
    [-0.088, 0.088].forEach((x) => {
      addMesh(
        torsoGroup,
        trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 12)),
        machinedChromeMat,
        [x, 1.02, 0.045],
        [0.16, 0, x > 0 ? 0.16 : -0.16],
      );
    });

    // 3. Integrated Shoulders, Contoured Arms & Multi-Finger Sculpted Hands
    const upperArmCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.058, -0.43),
      new THREE.Vector2(0.076, -0.34),
      new THREE.Vector2(0.09, -0.2),
      new THREE.Vector2(0.086, -0.07),
      new THREE.Vector2(0.068, -0.02),
    ]);
    const upperArmGeo = trackGeo(new THREE.LatheGeometry(upperArmCurve.getPoints(16), 28));

    const forearmCurve = new THREE.SplineCurve([
      new THREE.Vector2(0.05, -0.4),
      new THREE.Vector2(0.058, -0.3),
      new THREE.Vector2(0.078, -0.15),
      new THREE.Vector2(0.074, -0.04),
      new THREE.Vector2(0.055, 0.0),
    ]);
    const forearmGeo = trackGeo(new THREE.LatheGeometry(forearmCurve.getPoints(16), 28));

    const buildArm = (side: -1 | 1) => {
      const shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(side * 0.455, 0.775, -0.008);
      torsoGroup.add(shoulderPivot);

      // Recessed matte-carbon rotary shoulder socket + machined bearing ring
      addMesh(shoulderPivot, trackGeo(new THREE.SphereGeometry(0.108, 24, 18)), carbonJointMat, [0, 0, 0]);
      addMesh(
        shoulderPivot,
        trackGeo(new THREE.TorusGeometry(0.104, 0.011, 10, 28)),
        machinedChromeMat,
        [side * 0.012, 0, 0],
        [0, Math.PI / 2, 0],
      );

      // Swept aerodynamic deltoid pauldron curving tightly over the shoulder into the bicep
      addMesh(
        shoulderPivot,
        trackGeo(new THREE.SphereGeometry(0.145, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.64)),
        titaniumArmorMat,
        [side * 0.024, 0.018, 0],
        [0.05, 0, -side * 0.56],
        [0.86, 1.18, 0.94],
      );
      // Secondary dark-alloy outer shoulder vent accent
      addMesh(
        shoulderPivot,
        trackGeo(new THREE.CapsuleGeometry(0.036, 0.11, 8, 14)),
        gunmetalTrimMat,
        [side * 0.118, -0.025, 0],
        [0, 0, side * 0.18],
        [0.65, 1.0, 1.1],
      );

      // Contoured brushed-titanium bicep sleeve over dark carbon inner humerus
      addMesh(
        shoulderPivot,
        trackGeo(new THREE.CylinderGeometry(0.052, 0.048, 0.42, 18)),
        carbonJointMat,
        [side * 0.046, -0.23, 0.005],
        [0.04, 0, side * 0.08],
      );
      addMesh(
        shoulderPivot,
        upperArmGeo,
        titaniumArmorMat,
        [side * 0.048, -0.02, 0.006],
        [0.04, 0, side * 0.08],
        [0.96, 1.0, 1.06],
      );

      // Articulated Elbow Pivot (natural poised 24° forward flexion)
      const elbowPivot = new THREE.Group();
      elbowPivot.position.set(side * 0.082, -0.45, 0.022);
      elbowPivot.rotation.set(-0.42, side * -0.16, -side * 0.07);
      shoulderPivot.add(elbowPivot);

      addMesh(elbowPivot, trackGeo(new THREE.SphereGeometry(0.07, 22, 16)), carbonJointMat, [0, 0, 0]);
      addMesh(
        elbowPivot,
        trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.155, 18)),
        machinedChromeMat,
        [0, 0, 0],
        [0, 0, Math.PI / 2],
      );

      // Contoured sculpted forearm armor + outer dark-alloy ridge
      addMesh(elbowPivot, forearmGeo, titaniumArmorMat, [0, -0.015, 0.008], [0, 0, 0], [0.95, 1.0, 1.08]);
      addMesh(elbowPivot, trackGeo(new THREE.BoxGeometry(0.024, 0.28, 0.052)), gunmetalTrimMat, [
        side * 0.068,
        -0.21,
        0.006,
      ]);
      // Machined chrome wrist collar
      addMesh(
        elbowPivot,
        trackGeo(new THREE.TorusGeometry(0.052, 0.009, 10, 28)),
        machinedChromeMat,
        [0, -0.415, 0.008],
        [Math.PI / 2, 0, 0],
      );

      // Sculpted Multi-Finger Articulated Humanoid Hand
      const handGroup = new THREE.Group();
      handGroup.position.set(0, -0.46, 0.016);
      handGroup.rotation.set(0.08, side * -0.34, 0);
      elbowPivot.add(handGroup);

      // Tapered palm chassis
      addMesh(handGroup, trackGeo(new THREE.BoxGeometry(0.068, 0.088, 0.032)), gunmetalTrimMat, [0, -0.022, 0]);
      addMesh(handGroup, trackGeo(new THREE.BoxGeometry(0.064, 0.062, 0.012)), titaniumArmorMat, [0, -0.018, -0.014]);

      // 4 Individually staggered gently curled fingers
      [-0.024, -0.008, 0.008, 0.024].forEach((fx, idx) => {
        const fingerLen = idx === 1 || idx === 2 ? 0.062 : idx === 0 ? 0.054 : 0.044;
        addMesh(
          handGroup,
          trackGeo(new THREE.CapsuleGeometry(0.0072, fingerLen, 6, 10)),
          titaniumArmorMat,
          [fx, -0.095 - (fingerLen - 0.05) * 0.4, 0.012],
          [-0.28 - idx * 0.03, 0, 0],
        );
      });

      // Opposable sculpted thumb
      addMesh(
        handGroup,
        trackGeo(new THREE.CapsuleGeometry(0.009, 0.044, 6, 10)),
        titaniumArmorMat,
        [-side * 0.042, -0.04, 0.024],
        [-0.3, 0, side * 0.42],
      );

      return { shoulderPivot, elbowPivot };
    };

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // 4. Sculpted Aerospace Helmet Head (Brow Cowl, Cheek Fairings, Full Curved Obsidian Visor)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.245, 0.018);
    torsoGroup.add(headGroup);

    // Refined oval cranial shell
    addMesh(
      headGroup,
      trackGeo(new THREE.SphereGeometry(0.305, 48, 36)),
      titaniumArmorMat,
      [0, 0.052, -0.018],
      [0, 0, 0],
      [0.9, 1.14, 1.03],
    );

    // Sculpted subtle crown crest & brow fairing framing the top edge of the visor
    addMesh(
      headGroup,
      trackGeo(new THREE.CapsuleGeometry(0.046, 0.34, 10, 20)),
      gunmetalTrimMat,
      [0, 0.315, -0.03],
      [Math.PI / 2 - 0.16, 0, 0],
      [1.1, 1.0, 0.52],
    );
    // Subtle dark recessed chin guard / lower jawline contour
    addMesh(
      headGroup,
      trackGeo(new THREE.SphereGeometry(0.218, 36, 26)),
      gunmetalTrimMat,
      [0, -0.145, 0.036],
      [0.14, 0, 0],
      [0.82, 0.82, 0.94],
    );

    // Full wrap-around smoked obsidian glass face visor (phi centered at PI/2 = +Z front)
    const visorGeo = trackGeo(
      new THREE.SphereGeometry(0.312, 52, 38, Math.PI * 0.14, Math.PI * 0.72, Math.PI * 0.24, Math.PI * 0.51),
    );
    addMesh(headGroup, visorGeo, visorGlassMat, [0, 0.042, 0.012], [0, 0, 0], [0.916, 1.125, 1.035]);

    // Precision brushed-chrome acoustic temple ear pods framing the visor perimeter
    [-1, 1].forEach((side) => {
      addMesh(
        headGroup,
        trackGeo(new THREE.CylinderGeometry(0.082, 0.094, 0.046, 30)),
        carbonJointMat,
        [side * 0.278, 0.025, -0.016],
        [0, 0, Math.PI / 2],
      );
      addMesh(
        headGroup,
        trackGeo(new THREE.TorusGeometry(0.068, 0.01, 12, 30)),
        machinedChromeMat,
        [side * 0.301, 0.025, -0.016],
        [0, Math.PI / 2, 0],
      );
      // Recessed micro-dot center cap on ear pod
      addMesh(
        headGroup,
        trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 20)),
        gunmetalTrimMat,
        [side * 0.302, 0.025, -0.016],
        [0, 0, Math.PI / 2],
      );
    });

    // Expressive Curved Micro-OLED Eyes + Soft Optical Bloom Halos pivoted at exact visor sphere center
    const eyesPivot = new THREE.Group();
    eyesPivot.position.set(0, 0.042, 0.012);
    headGroup.add(eyesPivot);

    const eyeGeo = trackGeo(new THREE.CapsuleGeometry(0.021, 0.03, 10, 18));
    const eyeAngle = 0.255;
    const eyeX = Math.sin(eyeAngle) * 0.288;
    const eyeZ = Math.cos(eyeAngle) * 0.325;

    const leftEye = new THREE.Mesh(eyeGeo, eyeLeftMat);
    leftEye.position.set(-eyeX, 0.012, eyeZ);
    leftEye.rotation.y = -eyeAngle;
    leftEye.scale.set(1, 1, 0.22);
    eyesPivot.add(leftEye);

    const leftEyeHalo = new THREE.Sprite(eyeGlowLeftMat);
    leftEyeHalo.position.set(-eyeX * 0.96, 0.012, eyeZ + 0.002);
    leftEyeHalo.scale.set(0.135, 0.135, 1);
    eyesPivot.add(leftEyeHalo);

    const rightEye = new THREE.Mesh(eyeGeo, eyeRightMat);
    rightEye.position.set(eyeX, 0.012, eyeZ);
    rightEye.rotation.y = eyeAngle;
    rightEye.scale.set(1, 1, 0.22);
    eyesPivot.add(rightEye);

    const rightEyeHalo = new THREE.Sprite(eyeGlowRightMat);
    rightEyeHalo.position.set(eyeX * 0.96, 0.012, eyeZ + 0.002);
    rightEyeHalo.scale.set(0.135, 0.135, 1);
    eyesPivot.add(rightEyeHalo);

    // ── Studio Chiaroscuro + Live Cursor-as-Light-Source Rig ───────────────
    // Restrained ambient so the cursor SpotLight + PointLight genuinely sculpt light & shadow in real time
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.16);
    scene.add(ambient);

    // Razor-crisp edge separation rim lights
    const rimBackLeft = new THREE.DirectionalLight(0xe2e8f0, 2.1);
    rimBackLeft.position.set(-3.4, 3.2, -3.5);
    scene.add(rimBackLeft);

    const rimBackRight = new THREE.DirectionalLight(0x3b82f6, 1.15);
    rimBackRight.position.set(3.4, 1.5, -3.2);
    scene.add(rimBackRight);

    // PRIMARY CURSOR KEY-LIGHT (Directly driven by user cursor in 3D space)
    const cursorSpot = new THREE.SpotLight(0xf6f9ff, 78, 19, Math.PI * 0.26, 0.78, 1.3);
    cursorSpot.position.set(1.2, 1.8, 3.8);
    cursorSpot.castShadow = true;
    cursorSpot.shadow.mapSize.width = 512;
    cursorSpot.shadow.mapSize.height = 512;
    cursorSpot.shadow.bias = -0.0005;
    scene.add(cursorSpot);

    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0.88, 0);
    scene.add(spotTarget);
    cursorSpot.target = spotTarget;

    // Close-range specular cursor light sweeping luminous glints across curved glass & brushed titanium
    const cursorPoint = new THREE.PointLight(0xf6f9ff, 28, 11, 1.48);
    cursorPoint.position.set(1.0, 1.5, 2.3);
    scene.add(cursorPoint);

    // ── Pointer Tracking (Outside React Render Cycle) ──────────────────────
    const target = { x: 0.16, y: 0.1 };
    const current = { x: 0.16, y: 0.1, headX: 0.16, headY: 0.1, torsoX: 0.16, torsoY: 0.1 };

    const onPointerMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.36;

      target.x = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.4)));
      target.y = Math.max(-1, Math.min(1, -(e.clientY - cy) / (window.innerHeight * 0.4)));
    };

    const onPointerLeave = () => {
      target.x = 0.08;
      target.y = 0.04;
    };

    if (!reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('mouseleave', onPointerLeave);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(1, Math.floor(entry.contentRect.width));
      const nextH = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH, false);
    });
    resizeObserver.observe(host);

    // ── Animation & Dynamic Light Loop ─────────────────────────────────────
    const clock = new THREE.Clock();
    const targetColor = new THREE.Color();
    const targetLightColor = new THREE.Color();
    const targetCoreColor = new THREE.Color();
    const dimColor = new THREE.Color(0x283244);
    let blinkTimer = 3.2;
    let rafId = 0;

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      const activePosture = postureRef.current;
      const cfg = POSTURE_CONFIG[activePosture];

      const lightLerp = 1 - Math.exp(-14 * dt);
      const headLerp = 1 - Math.exp(-9.5 * dt);
      const torsoLerp = 1 - Math.exp(-4.8 * dt);
      const colorLerp = 1 - Math.exp(-14 * dt);

      current.x += (target.x - current.x) * lightLerp;
      current.y += (target.y - current.y) * lightLerp;
      current.headX += (target.x - current.headX) * headLerp;
      current.headY += (target.y - current.headY) * headLerp;
      current.torsoX += (target.x - current.torsoX) * torsoLerp;
      current.torsoY += (target.y - current.torsoY) * torsoLerp;

      // Move 3D cursor light rig dynamically across the humanoid & curved glass visor
      cursorSpot.position.set(current.x * 4.5, current.y * 2.7 + 1.55, 3.55);
      cursorPoint.position.set(current.x * 3.1, current.y * 2.0 + 1.38, 2.25);
      spotTarget.position.set(current.torsoX * 0.24, 0.9 + current.torsoY * 0.16, 0);

      targetLightColor.setHex(cfg.lightTint);
      cursorSpot.color.lerp(targetLightColor, 1 - Math.exp(-8 * dt));
      cursorPoint.color.lerp(targetLightColor, 1 - Math.exp(-8 * dt));

      // Affirmative click nod impulse
      nodImpulseRef.current *= Math.exp(-6 * dt);
      const nodOffset = Math.sin(nodImpulseRef.current * Math.PI) * 0.14;

      // Subtle breathing
      const breath = reducedMotion ? 0 : Math.sin(t * 1.45) * 0.017;
      robotRoot.position.y = -0.08 + breath;

      // Full 3D head face-tracking + expressive curiosity tilt
      headGroup.rotation.y = current.headX * 0.68;
      headGroup.rotation.x = -current.headY * 0.36 + nodOffset + (activePosture === 'inspect' ? 0.06 : 0);
      headGroup.rotation.z = -current.headX * 0.095;

      // Secondary upper-torso turn + lean
      torsoGroup.rotation.y = current.torsoX * 0.28;
      torsoGroup.rotation.x = -current.torsoY * 0.085 + (activePosture === 'inspect' ? 0.04 : 0);

      // Expressive articulated arms & posture gestures
      const armSway = reducedMotion ? 0 : Math.sin(t * 1.45 - 0.5) * 0.022;
      const inspectRaise = activePosture === 'inspect' ? -0.58 : 0;
      const failoverBrace = activePosture === 'failover' ? 0.16 : 0;

      leftArm.shoulderPivot.rotation.x = -current.torsoY * 0.1 + armSway - failoverBrace + current.torsoX * 0.06;
      leftArm.shoulderPivot.rotation.z = -0.1 - failoverBrace * 0.35;
      leftArm.elbowPivot.rotation.x = -0.42 - failoverBrace * 1.1;

      rightArm.shoulderPivot.rotation.x =
        -current.torsoY * 0.1 - armSway + inspectRaise * 0.45 - failoverBrace - current.torsoX * 0.06;
      rightArm.shoulderPivot.rotation.z = 0.1 + failoverBrace * 0.35;
      rightArm.elbowPivot.rotation.x = -0.42 + inspectRaise - failoverBrace * 1.1;

      // Curved OLED eyes micro-track seamlessly along visor sphere + optical bloom + blink
      eyesPivot.rotation.y = current.headX * 0.095;
      eyesPivot.rotation.x = -current.headY * 0.075;

      blinkTimer -= dt;
      let blinkScale = 1;
      if (!reducedMotion && blinkTimer <= 0) {
        if (blinkTimer > -0.13) {
          blinkScale = 0.08;
        } else {
          blinkTimer = 3.8 + Math.random() * 2.8;
        }
      }

      const eyeScaleX = activePosture === 'inspect' ? 1.55 : 1.0;
      const eyeScaleY = (activePosture === 'inspect' ? 0.46 : 1.0) * blinkScale;

      leftEye.scale.x += (eyeScaleX - leftEye.scale.x) * headLerp;
      leftEye.scale.y += ((activePosture === 'failover' ? 0.28 : eyeScaleY) - leftEye.scale.y) * 0.35;
      rightEye.scale.x += (eyeScaleX - rightEye.scale.x) * headLerp;
      rightEye.scale.y += (eyeScaleY - rightEye.scale.y) * 0.35;

      targetColor.setHex(cfg.hex);
      targetCoreColor.setHex(cfg.coreHex);
      eyeRightMat.color.lerp(targetColor, colorLerp);
      eyeLeftMat.color.lerp(activePosture === 'failover' ? dimColor : targetColor, colorLerp);
      coreLedMat.color.lerp(targetColor, colorLerp);
      coreLight.color.lerp(targetCoreColor, colorLerp);

      eyeGlowRightMat.color.lerp(targetColor, colorLerp);
      eyeGlowLeftMat.color.lerp(activePosture === 'failover' ? dimColor : targetColor, colorLerp);
      eyeGlowRightMat.opacity = 0.38 * Math.max(0.15, blinkScale);
      eyeGlowLeftMat.opacity = (activePosture === 'failover' ? 0.06 : 0.38) * Math.max(0.15, blinkScale);

      renderer.render(scene, camera);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      envTarget.dispose();
      pmrem.dispose();
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [webglSupported]);

  const currentCfg = POSTURE_CONFIG[posture];

  const handleSelectPosture = (next: SentinelPosture) => {
    setPosture(next);
    onPostureChange?.(next);
  };

  const handleCyclePosture = () => {
    const idx = POSTURE_ORDER.indexOf(posture);
    const next = POSTURE_ORDER[(idx + 1) % POSTURE_ORDER.length];
    handleSelectPosture(next);
  };

  return (
    <div ref={stageRef} className="relative w-full flex flex-col items-center gap-3 select-none">
      {/* Unclipped Seamless 3D Humanoid Canvas */}
      <div
        role="button"
        tabIndex={0}
        onClick={handleCyclePosture}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCyclePosture();
          }
        }}
        data-sentinel-interactive="true"
        aria-label={`Atomic 3D humanoid sentinel, posture ${currentCfg.label}. Move cursor to illuminate and click to cycle mode.`}
        className="relative w-full max-w-[600px] h-[440px] sm:h-[535px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--brand-accent)] rounded-xl"
        style={{
          maskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)',
        }}
      >
        {!webglSupported ? (
          <div className="w-full h-full ops-panel ops-grid-bg flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">
            3D WebGL viewport unavailable in this browser
          </div>
        ) : (
          <div ref={canvasHostRef} className="w-full h-full" />
        )}
      </div>

      {/* Quiet Interactive Posture Switcher */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <div
          role="group"
          aria-label="Sentinel posture"
          className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
        >
          {POSTURE_ORDER.map((mode) => {
            const active = posture === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleSelectPosture(mode)}
                className={`btn-press px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] border border-transparent'
                }`}
              >
                {POSTURE_CONFIG[mode].label}
              </button>
            );
          })}
        </div>
        <span className="text-xs font-mono text-[var(--text-muted)]">{currentCfg.readout}</span>
      </div>
    </div>
  );
};

export default HumanoidSentinel;
