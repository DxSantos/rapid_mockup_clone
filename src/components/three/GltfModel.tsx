"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

interface Props {
  /** URL do modelo GLB/glTF (data URL ou pública). */
  url: string;
  /** Textura da arte composta aplicada nos materiais (UV do asset). */
  texture?: THREE.Texture | null;
  /** Aplicar `texture` em todos os materiais do modelo. */
  applyArtwork?: boolean;
}

/**
 * Carrega um modelo 3D real em **GLB ou glTF**, clona a cena, centraliza e
 * normaliza a escala, habilita sombras e aplica a textura da arte via
 * **UV mapping** (material.map). Falha silenciosa -> `null`.
 */
export function GltfModel({ url, texture = null, applyArtwork = true }: Props) {
  const [model, setModel] = useState<THREE.Group | null>(null);
  const loaderRef = useRef<GLTFLoader | null>(null);

  const loader = useMemo(() => {
    const instance = new GLTFLoader();
    instance.setCrossOrigin("anonymous");
    loaderRef.current = instance;
    return instance;
  }, []);

  useEffect(() => {
    if (!url) {
      setModel(null);
      return;
    }
    let alive = true;

    loader.load(
      url,
      (gltf) => {
        if (!alive) return;
        const root = (gltf.scene ?? gltf.scenes?.[0] ?? new THREE.Group()).clone(true);

        // Centralizar na origem e normalizar escala para caber no produto.
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        if (!box.isEmpty() && Number.isFinite(box.min.x)) {
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const scale = 1 / maxDim;
          root.position.sub(center.multiplyScalar(scale));
          root.scale.multiplyScalar(scale);
        }

        // Malha principal (maior volume): é nela que a arte é aplicada por UV,
        // evitando tingir bases, pires, alças ou detalhes do modelo.
        let mainMesh: THREE.Mesh | null = null;
        let mainVolume = -1;
        root.updateMatrixWorld(true);
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mbox = new THREE.Box3().setFromObject(mesh);
          const msize = mbox.getSize(new THREE.Vector3());
          const volume = msize.x * msize.y * msize.z;
          if (volume > mainVolume) {
            mainVolume = volume;
            mainMesh = mesh;
          }
        });
        root.userData.mainMesh = mainMesh;

        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const cloned = mats.map((material) => {
            const c = material.clone();
            const std = c as THREE.MeshStandardMaterial & { map?: THREE.Texture | null };
            c.userData.originalMap = std.map ?? null;
            return c;
          });
          mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0];
        });

        setModel(root);
      },
      undefined,
      () => {
        if (alive) setModel(null);
      },
    );

    return () => {
      alive = false;
    };
  }, [loader, url]);

  // Aplicar/atualizar a textura da arte (UV) apenas na malha principal.
  useEffect(() => {
    if (!model) return;
    const mainMesh = model.userData.mainMesh as THREE.Mesh | null | undefined;
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const isMain = !mainMesh || mesh === mainMesh;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of mats) {
        const std = material as THREE.MeshStandardMaterial;
        if (!("map" in std)) continue;
        const original = (material.userData.originalMap as THREE.Texture | null) ?? null;
        if (applyArtwork && texture && isMain) std.map = texture;
        else std.map = original;
        std.needsUpdate = true;
      }
    });
  }, [model, texture, applyArtwork]);

  if (!model) return null;
  return <primitive object={model} />;
}
