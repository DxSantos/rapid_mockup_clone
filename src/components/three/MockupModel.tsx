"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Artwork, Mockup, Model3D } from "@/lib/types";
import { getArtworkLayers } from "@/lib/artwork";
import { composeArtworkLayers, loadArtworkImages } from "@/lib/composeArtwork";
import { GltfModel } from "./GltfModel";

/** 1 cm = 0.01 unidades de cena. */
const CM = 0.01;

/** Modelos com superfície frontal curva: a arte precisa envolver o corpo. */
const CURVED = new Set<Model3D>(["caneca", "copo", "garrafa"]);

interface Props {
  mockup: Mockup;
  artwork: Artwork | null;
}

/** Dimensões efetivas (largura frontal, altura, profundidade) em unidades. */
function dims(mockup: Mockup) {
  const { widthCm, heightCm, depthCm } = mockup.dimensions;
  return {
    w: widthCm * CM,
    h: heightCm * CM,
    d: (depthCm ?? widthCm) * CM,
  };
}

/**
 * Textura da arte composta sobre a área de impressão.
 * Replicamos exatamente a transformação do palco 2D (posição, escala,
 * rotação) para que 2D e 3D fiquem visualmente idênticos.
 */
function useArtworkTexture(mockup: Mockup, artwork: Artwork | null) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const createdRef = useRef<THREE.Texture | null>(null);

  useEffect(() => {
    if (!artwork) {
      setTexture(null);
      return;
    }

    let alive = true;

    (async () => {
      try {
        const layers = getArtworkLayers(artwork);
        const images = await loadArtworkImages(layers);
        if (!alive) return;

        const area = mockup.printArea;
        // Densidade ~14 px/cm para manter nitidez na exportação.
        const w = Math.max(64, Math.round(area.widthCm * 14));
        const h = Math.max(64, Math.round(area.heightCm * 14));
        const canvas = composeArtworkLayers(layers, images, w, h);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;

        createdRef.current?.dispose();
        createdRef.current = tex;
        setTexture(tex);
      } catch {
        if (alive) setTexture(null);
      }
    })();

    return () => {
      alive = false;
    };
  }, [artwork, mockup]);

  useEffect(
    () => () => {
      createdRef.current?.dispose();
      createdRef.current = null;
    },
    [],
  );

  return texture;
}

/** Perfil de garrafa (raio × altura) para LatheGeometry. */
function bottleProfile(r: number, h: number): THREE.Vector2[] {
  return [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(r * 0.9, 0),
    new THREE.Vector2(r, h * 0.04),
    new THREE.Vector2(r, h * 0.55),
    new THREE.Vector2(r * 0.92, h * 0.66),
    new THREE.Vector2(r * 0.42, h * 0.78),
    new THREE.Vector2(r * 0.36, h * 0.94),
    new THREE.Vector2(r * 0.4, h * 0.98),
    new THREE.Vector2(r * 0.4, h),
    new THREE.Vector2(0, h),
  ];
}

/** Contorno de camiseta vista de frente (com decote). */
function shirtShape(w: number, h: number): THREE.Shape {
  const bw = w * 0.3;
  const top = h / 2;
  const sleeveOut = w * 0.22;
  const sleeveDrop = h * 0.2;
  const neck = h * 0.1;

  const s = new THREE.Shape();
  s.moveTo(-bw, top);
  s.lineTo(-bw - sleeveOut, top - sleeveDrop * 0.55);
  s.lineTo(-bw - sleeveOut * 0.55, top - sleeveDrop * 1.7);
  s.lineTo(-bw, top - sleeveDrop * 1.15);
  s.lineTo(-bw, -top);
  s.lineTo(bw, -top);
  s.lineTo(bw, top - sleeveDrop * 1.15);
  s.lineTo(bw + sleeveOut * 0.55, top - sleeveDrop * 1.7);
  s.lineTo(bw + sleeveOut, top - sleeveDrop * 0.55);
  s.lineTo(bw, top);
  s.lineTo(bw * 0.4, top - neck);
  s.lineTo(0, top - neck * 1.5);
  s.lineTo(-bw * 0.4, top - neck);
  s.closePath();
  return s;
}

/** Corpo do produto, sem a arte. */
function ProductBody({ mockup }: { mockup: Mockup }) {
  const { w, h, d } = dims(mockup);
  const color = mockup.preview.from;
  const isFabric = mockup.model3d === "camiseta" || mockup.model3d === "almofada";
  const roughness = isFabric ? 0.92 : 0.38;
  const metalness = isFabric ? 0 : 0.06;

  const shirtGeo = useMemo(() => {
    if (mockup.model3d !== "camiseta") return null;
    const geo = new THREE.ExtrudeGeometry(shirtShape(w, h), {
      depth: d * 0.32,
      bevelEnabled: true,
      bevelThickness: h * 0.05,
      bevelSize: h * 0.05,
      bevelSegments: 6,
    });
    geo.computeVertexNormals();
    geo.center();
    return geo;
  }, [mockup.model3d, w, h, d]);

  const bottleGeo = useMemo(() => {
    if (mockup.model3d !== "garrafa") return null;
    return new THREE.LatheGeometry(bottleProfile(w / 2, h), 48);
  }, [mockup.model3d, w, h]);

  const mat = isFabric ? (
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
  ) : (
    <meshPhysicalMaterial
      color={color}
      roughness={0.16}
      metalness={0}
      clearcoat={0.9}
      clearcoatRoughness={0.18}
      envMapIntensity={1.15}
      sheen={0}
    />
  );

  switch (mockup.model3d) {
    case "caneca": {
      const r = w / 2;
      const wall = Math.max(0.0022, r * 0.1);
      const inner = r - wall;
      const interior = "#c7c7cc";
      const ceramic = (
        <meshPhysicalMaterial
          color={color}
          roughness={0.14}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.12}
          envMapIntensity={1.2}
          side={THREE.DoubleSide}
        />
      );
      return (
        <group>
          {/* Corpo externo (abre no topo). */}
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[r, r * 0.98, h, 72, 1, true]} />
            {ceramic}
          </mesh>
          {/* Fundo externo. */}
          <mesh position={[0, -h / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <circleGeometry args={[r * 0.98, 72]} />
            {mat}
          </mesh>
          {/* Parede interna da cavidade. */}
          <mesh position={[0, h * 0.02, 0]}>
            <cylinderGeometry args={[inner, inner, h * 0.955, 72, 1, true]} />
            <meshStandardMaterial color={interior} roughness={0.5} metalness={0} side={THREE.BackSide} />
          </mesh>
          {/* Fundo interno da cavidade. */}
          <mesh position={[0, -h / 2 + h * 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[inner, 72]} />
            <meshStandardMaterial color={interior} roughness={0.5} metalness={0} />
          </mesh>
          {/* Borda arredondada do aro. */}
          <mesh position={[0, h / 2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[(r + inner) / 2, wall / 2, 20, 72]} />
            {mat}
          </mesh>
          {/* Alça em "D" totalmente por fora (base reta tocando o corpo). */}
          <mesh position={[r, h * 0.04, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
            <torusGeometry args={[r * 0.52, r * 0.085, 20, 56, Math.PI]} />
            {mat}
          </mesh>
        </group>
      );
    }

    case "copo": {
      const r = w / 2;
      return (
        <group>
          <mesh>
            <cylinderGeometry args={[r, r * 0.78, h, 48, 1, true]} />
            <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -h / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[r * 0.78, 48]} />
            {mat}
          </mesh>
        </group>
      );
    }

    case "garrafa":
      return (
        <group>
          {/* Malha interna para fechar o fundo. */}
          <mesh geometry={bottleGeo ?? undefined}>
            {mat}
          </mesh>
          <mesh position={[0, h * 1.005, 0]}>
            <cylinderGeometry args={[w * 0.2, w * 0.2, h * 0.03, 32]} />
            <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.4} />
          </mesh>
        </group>
      );

    case "camiseta":
      return <mesh geometry={shirtGeo ?? undefined}>{mat}</mesh>;

    case "caixa":
      return (
        <group>
          <mesh>
            <boxGeometry args={[w, h, d]} />
            {mat}
          </mesh>
          {/* Tampa/abertura da caixa. */}
          <mesh position={[0, h / 2 + h * 0.006, 0]}>
            <boxGeometry args={[w * 1.01, h * 0.012, d * 1.01]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
          </mesh>
        </group>
      );

    case "agenda":
      return (
        <group>
          <mesh>
            <boxGeometry args={[w, h, d]} />
            {mat}
          </mesh>
          {/* Miolo das páginas. */}
          <mesh position={[w * 0.505, 0, 0]}>
            <boxGeometry args={[w * 0.03, h * 0.94, d * 0.9]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.95} />
          </mesh>
          {/* Elástico. */}
          <mesh position={[w * 0.28, 0, d / 2 + d * 0.005]}>
            <boxGeometry args={[w * 0.035, h * 1.02, d * 0.03]} />
            <meshStandardMaterial color="#7c3aed" roughness={0.7} />
          </mesh>
        </group>
      );

    case "quadro":
      return (
        <group>
          {/* Moldura. */}
          <mesh>
            <boxGeometry args={[w, h, d * 0.55]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} />
          </mesh>
          {/* Tela. */}
          <mesh position={[0, 0, d * 0.28]}>
            <boxGeometry args={[w * 0.9, h * 0.9, d * 0.05]} />
            <meshStandardMaterial color="#ffffff" roughness={0.9} />
          </mesh>
        </group>
      );

    case "almofada":
      return (
        <group>
          <mesh scale={[1, 0.72, 0.42]}>
            <sphereGeometry args={[w / 2, 40, 24]} />
            {mat}
          </mesh>
          {/* Ziper. */}
          <mesh position={[0, -h * 0.28, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[w * 0.5, h * 0.02, d * 0.05]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.5} />
          </mesh>
        </group>
      );

    case "chaveiro":
      return (
        <group>
          <mesh>
            <boxGeometry args={[w, h, d]} />
            {mat}
          </mesh>
          <mesh position={[0, h / 2 + h * 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[h * 0.3, h * 0.055, 12, 32]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
          </mesh>
        </group>
      );

    case "kit":
      return (
        <group>
          {/* Base da cena. */}
          <mesh position={[0, -h * 0.42, 0]}>
            <boxGeometry args={[w * 1.7, h * 0.06, d * 1.7]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
          </mesh>
          {/* Item central. */}
          <mesh position={[0, -h * 0.1, 0]}>
            <boxGeometry args={[w * 0.6, h * 0.7, d * 0.6]} />
            {mat}
          </mesh>
          {/* Item lateral esquerdo. */}
          <mesh position={[-w * 0.55, -h * 0.2, d * 0.15]}>
            <cylinderGeometry args={[w * 0.16, w * 0.14, h * 0.5, 32]} />
            {mat}
          </mesh>
          {/* Item lateral direito. */}
          <mesh position={[w * 0.55, -h * 0.24, -d * 0.1]}>
            <boxGeometry args={[w * 0.32, h * 0.42, d * 0.32]} />
            {mat}
          </mesh>
        </group>
      );

    default:
      return (
        <mesh>
          <boxGeometry args={[w, h, d]} />
          {mat}
        </mesh>
      );
  }
}

/**
 * A arte aplicada sobre a printArea.
 * Em superfícies curvas usamos um patch de cilindro — o UV mapping
 * natural do CylinderGeometry faz a textura envolver o produto.
 */
function ArtworkDecal({ mockup, texture }: { mockup: Mockup; texture: THREE.Texture }) {
  const { w, h, d } = dims(mockup);
  const area = mockup.printArea;
  const curved = CURVED.has(mockup.model3d);

  if (curved) {
    const r = w / 2;
    const thetaCenter = (area.x + area.width / 2 - 0.5) * Math.PI;
    const thetaLength = Math.max(0.05, area.width * Math.PI);
    const thetaStart = thetaCenter - thetaLength / 2;
    const patchH = Math.max(0.01, area.height * h);
    const centerY = h / 2 - (area.y + area.height / 2) * h;

    return (
      <mesh position={[0, centerY, 0]} renderOrder={2} castShadow>
        <cylinderGeometry
          args={[r * 1.004, r * 1.004, patchH, 40, 1, true, thetaStart, thetaLength]}
        />
        <meshStandardMaterial
          map={texture}
          transparent
          roughness={0.5}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-2}
          side={THREE.DoubleSide}
        />
      </mesh>
    );
  }

  const pw = Math.max(0.01, area.width * w);
  const ph = Math.max(0.01, area.height * h);
  const cx = (area.x + area.width / 2 - 0.5) * w;
  const cy = (0.5 - (area.y + area.height / 2)) * h;
  const z = d / 2 + 0.0015;

  return (
    <mesh position={[cx, cy, z]} renderOrder={2} castShadow>
      <planeGeometry args={[pw, ph]} />
      <meshStandardMaterial
        map={texture}
        transparent
        roughness={0.5}
        metalness={0}
        polygonOffset
        polygonOffsetFactor={-2}
      />
    </mesh>
  );
}

/**
 * Modelo 3D do mockup: corpo paramétrico + arte texturizada na
 * área de impressão, com o produto centralizado na origem.
 */
export function MockupModel({ mockup, artwork }: Props) {
  const texture = useArtworkTexture(mockup, artwork);
  const { h } = dims(mockup);

  // Modelo 3D real (GLB/glTF) quando disponível; senão geometria paramétrica.
  const modelUrl = (mockup as Mockup & { modelUrl?: string | null }).modelUrl ?? null;
  if (modelUrl) {
    return <GltfModel url={modelUrl} texture={texture} applyArtwork={Boolean(texture)} />;
  }

  return (
    <group position={[0, -h / 2, 0]}>
      <ProductBody mockup={mockup} />
      {texture ? <ArtworkDecal mockup={mockup} texture={texture} /> : null}
    </group>
  );
}
