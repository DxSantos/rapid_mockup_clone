"use client";

import { useEffect, useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Mockup } from "@/lib/types";
import type { Scene3D } from "@/lib/scene3d";
import { MockupModel } from "./MockupModel";

interface Props {
  scene: Scene3D;
  mockups: Mockup[];
  /** Escala global do grupo. */
  scale?: number;
}

function Lighting() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.5;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-5, 2, -4]} intensity={0.5} />
      <directionalLight position={[0, -3, 3]} intensity={0.25} />
    </>
  );
}

function Orbit() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const controls = useMemo(() => new OrbitControls(camera, gl.domElement), [camera, gl]);

  useEffect(() => {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.target.set(0, 0, 0);
    controls.update();
    return () => controls.dispose();
  }, [controls]);

  useFrame(() => controls.update());
  return null;
}

/** Cena 3D multiobjeto reutilizável. */
export function SceneCanvas({ scene, mockups, scale = 1 }: Props) {
  const mockupMap = useMemo(() => new Map(mockups.map((m) => [m.id, m])), [mockups]);
  const bg = scene.stageBg === "transparent" ? "#0f172a" : scene.stageBg;
  const alpha = scene.stageBg === "transparent";

  return (
    <div
      data-testid="scene3d-canvas"
      className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-slate-200"
      style={{ backgroundColor: alpha ? "#0f172a" : bg }}
    >
      <Canvas
        shadows
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        camera={{ fov: 35, near: 0.05, far: 200, position: [3, 2, 5] }}
        dpr={[1, 2]}
      >
        <color attach="background" args={[bg]} />
        <Lighting />
        <Orbit />
        <group scale={scale}>
          {scene.objects
            .slice()
            .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0))
            .map((obj) => {
              const mockup = mockupMap.get(obj.mockupId);
              if (!mockup) return null;
              return (
                <group
                  key={obj.id}
                  position={[obj.position.x, obj.position.y, obj.position.z]}
                  rotation={[obj.rotation.x, obj.rotation.y, obj.rotation.z]}
                  scale={obj.scale}
                >
                  <MockupModel mockup={mockup} artwork={obj.artwork ?? null} />
                </group>
              );
            })}
        </group>
      </Canvas>
      <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-slate-500 shadow-sm">
        Arraste para girar · roda para zoom · {scene.objects.length} objeto(s)
      </p>
    </div>
  );
}
