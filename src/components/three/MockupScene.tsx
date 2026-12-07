"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import type { Artwork, Mockup } from "@/lib/types";
import { MockupModel } from "./MockupModel";

/** API imperativa da cena usada pelas exportações (PNG, MP4, GLB). */
export interface SceneHandle {
  /** Recarrega o enquadramento inicial do modelo. */
  resetView: () => void;
  /** PNG do render atual em alta resolução (fator sobre o tamanho do canvas). */
  capturePNG: (scale?: number) => string | null;
  /** Vídeo do modelo girando 360° (MP4 com fallback WebM). */
  recordTurntable: (seconds?: number, outputWidth?: number) => Promise<Blob>;
  /** Arquivo GLB (glTF binário) do modelo com a textura da arte. */
  exportGLB: () => Promise<Blob>;
}

interface Props {
  mockup: Mockup;
  artwork: Artwork | null;
  /** Cor de fundo do palco (hex) ou "transparent" para fundo alfa. */
  stageBg: string;
  /** Recebe a API da cena quando ela fica pronta. */
  handleRef?: React.RefObject<SceneHandle | null>;
}

/** Estado da volta 360° usada na gravação. */
interface SpinRig {
  spinning: boolean;
  start: number;
  duration: number;
  baseY: number;
}

/** Controlador da gravação MP4 (WebCodecs), consumido no loop de render. */
interface Mp4Recorder {
  encoder: VideoEncoder;
  muxer: Muxer<ArrayBufferTarget>;
  start: number;
  durationMs: number;
  fps: number;
  nextFrameAt: number;
  frames: number;
  resolve: (blob: Blob) => void;
  reject: (error: Error) => void;
  settled: boolean;
  /** Canvas auxiliar para gravar em resolução maior que a da tela. */
  captureCanvas?: HTMLCanvasElement;
  captureCtx?: CanvasRenderingContext2D;
}

/**
 * Gera um HDRI de estúdio procedural (equirretangular) com softboxes.
 * Substitui o RoomEnvironment e dá reflexos realistas (mancha brilhante) à
 * cerâmica, sem depender de arquivos HDR externos.
 */
function createStudioEnvTexture(): THREE.Texture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Fundo: teto claro → parede → piso (estúdio fotográfico).
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.42, "#eef1f5");
    grad.addColorStop(0.5, "#dfe3e9");
    grad.addColorStop(1, "#aab1bc");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const softbox = (cx: number, cy: number, rx: number, ry: number, intensity: number) => {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1);
      g.addColorStop(0, `rgba(255,255,255,${intensity})`);
      g.addColorStop(0.6, `rgba(255,255,255,${intensity * 0.5})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rx, ry);
      ctx.translate(-cx, -cy);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Softbox principal, secundária e preenchimento inferior.
    softbox(w * 0.3, h * 0.24, w * 0.24, h * 0.32, 1);
    softbox(w * 0.76, h * 0.2, w * 0.18, h * 0.24, 0.85);
    softbox(w * 0.5, h * 0.82, w * 0.45, h * 0.22, 0.3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tone mapping + sombras suaves (qualidade de render profissional). */
function RendererConfig() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
  }, [gl]);
  return null;
}

/** Iluminação de estúdio + ambiente PBR para reflexos suaves. */
function StudioLighting() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const key = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envSource = createStudioEnvTexture();
    const target = pmrem.fromEquirectangular(envSource);
    scene.environment = target.texture;
    scene.environmentIntensity = 1;
    envSource.dispose();

    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return (
    <>
      <ambientLight intensity={0.25} />
      <hemisphereLight args={[0xffffff, 0x8f96a3, 0.35]} />
      <directionalLight
        ref={key}
        position={[3, 6, 4]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-radius={6}
      >
        <orthographicCamera attach="shadow-camera" args={[-0.4, 0.4, 0.4, -0.4, 0.01, 20]} />
      </directionalLight>
      <directionalLight position={[-5, 2, -4]} intensity={0.5} />
      <directionalLight position={[0, -3, 3]} intensity={0.15} />
    </>
  );
}

/** Habilita sombras em todas as malhas do modelo. */
function useShadowCaster(modelRef: React.RefObject<THREE.Group | null>, deps: unknown[]) {
  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Fundo do render: cor do palco ou alfa quando "transparent". */
function StageBackground({ stageBg }: { stageBg: string }) {
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    if (stageBg === "transparent") gl.setClearColor(0x000000, 0);
    else gl.setClearColor(new THREE.Color(stageBg), 1);
  }, [gl, stageBg]);

  return null;
}

/** Fundo de estúdio com gradiente suave (estilo foto de produto). */
function StudioBackdrop() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createLinearGradient(0, 0, 0, 256);
      gradient.addColorStop(0, "#f7f8fa");
      gradient.addColorStop(0.55, "#eceef2");
      gradient.addColorStop(1, "#dcdfe5");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 8, 256);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  return (
    <mesh scale={[1, 1, 1]}>
      <sphereGeometry args={[60, 32, 32]} />
      <meshBasicMaterial map={texture} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

/** Órbita com amortecimento (arrastar para girar, roda para zoom). */
function OrbitRig({ controlsRef }: { controlsRef: React.RefObject<OrbitControls | null> }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const controls = useMemo(() => new OrbitControls(camera, gl.domElement), [camera, gl]);

  useEffect(() => {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.9;
    controls.zoomSpeed = 0.8;
    controlsRef.current = controls;
    return () => {
      if (controlsRef.current === controls) controlsRef.current = null;
      controls.dispose();
    };
  }, [controls, controlsRef]);

  return null;
}

/**
 * Enquadra a câmera no volume real do modelo (bounding box) —
 * funciona para qualquer geometria, inclusive kits assimétricos.
 */
function Framing({
  modelRef,
  controlsRef,
  groundRef,
  frameKey,
}: {
  modelRef: React.RefObject<THREE.Group | null>;
  controlsRef: React.RefObject<OrbitControls | null>;
  groundRef?: React.RefObject<THREE.Mesh | null>;
  frameKey: string;
}) {
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    model.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(model);
    if (box.isEmpty() || !Number.isFinite(box.min.x)) return;

    // Posiciona o chão exatamente na base do modelo (sombra de contato).
    if (groundRef?.current) {
      groundRef.current.position.y = box.min.y + 0.0005;
    }

    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(0.04, box.getBoundingSphere(new THREE.Sphere()).radius);
    const perspective = camera as THREE.PerspectiveCamera;
    const fovRad = (perspective.fov * Math.PI) / 180;
    const distance = (radius / Math.tan(fovRad / 2)) * 1.7;

    camera.position.copy(center).addScaledVector(new THREE.Vector3(0.4, 0.3, 1).normalize(), distance);
    perspective.near = Math.max(0.01, distance / 100);
    perspective.far = distance * 40;
    perspective.updateProjectionMatrix();

    const controls = controlsRef.current;
    if (controls) {
      controls.target.copy(center);
      controls.minDistance = radius * 0.75;
      controls.maxDistance = radius * 10;
      controls.update();
    }
  }, [frameKey, camera, modelRef, controlsRef, groundRef]);

  return null;
}

/** Loop por frame: amortecimento da órbita, volta 360° e codificação MP4. */
function SceneRuntime({
  modelRef,
  controlsRef,
  rigRef,
  mp4Ref,
}: {
  modelRef: React.RefObject<THREE.Group | null>;
  controlsRef: React.RefObject<OrbitControls | null>;
  rigRef: React.RefObject<SpinRig>;
  mp4Ref: React.RefObject<Mp4Recorder | null>;
}) {
  const canvas = useThree((s) => s.gl.domElement);

  useFrame((_, delta) => {
    controlsRef.current?.update(delta);

    const rig = rigRef.current;
    const model = modelRef.current;
    if (rig.spinning && model) {
      const t = Math.min(1, (performance.now() - rig.start) / rig.duration);
      model.rotation.y = rig.baseY + t * Math.PI * 2;
      if (t >= 1) rig.spinning = false;
    }

    const rec = mp4Ref.current;
    if (!rec) return;
    const elapsed = performance.now() - rec.start;

    if (elapsed >= rec.durationMs) {
      mp4Ref.current = null;
      void finalizeMp4(rec);
      return;
    }

    if (rec.encoder.state === "configured" && elapsed >= rec.nextFrameAt) {
      try {
        let source: HTMLCanvasElement = canvas;
        if (rec.captureCanvas && rec.captureCtx) {
          rec.captureCtx.drawImage(canvas, 0, 0, rec.captureCanvas.width, rec.captureCanvas.height);
          source = rec.captureCanvas;
        }
        const frame = new VideoFrame(source, {
          timestamp: Math.round(elapsed * 1000),
          duration: Math.round(1_000_000 / rec.fps),
        });
        rec.encoder.encode(frame, { keyFrame: rec.frames % (rec.fps * 2) === 0 });
        frame.close();
        rec.frames += 1;
        rec.nextFrameAt += 1000 / rec.fps;
      } catch (err) {
        if (!rec.settled) {
          rec.settled = true;
          mp4Ref.current = null;
          rec.reject(err instanceof Error ? err : new Error("Falha ao codificar o vídeo."));
        }
      }
    }
  });

  return null;
}

/** Liga a API de exportação (SceneHandle) à cena montada. */
function SceneBridge({
  handleRef,
  modelRef,
  rigRef,
  mp4Ref,
  requestFrame,
}: {
  handleRef?: React.RefObject<SceneHandle | null>;
  modelRef: React.RefObject<THREE.Group | null>;
  rigRef: React.RefObject<SpinRig>;
  mp4Ref: React.RefObject<Mp4Recorder | null>;
  requestFrame: () => void;
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const live = useRef({ gl, scene, camera, size });
  useEffect(() => {
    live.current = { gl, scene, camera, size };
  }, [gl, scene, camera, size]);

  useEffect(() => {
    if (!handleRef) return;

    const handle: SceneHandle = {
      resetView: requestFrame,

      capturePNG: (scale = 2) => {
        const state = live.current;
        if (state.size.width < 2 || state.size.height < 2) return null;
        const previousRatio = state.gl.getPixelRatio();
        const perspective = state.camera instanceof THREE.PerspectiveCamera ? state.camera : null;
        const previousAspect = perspective?.aspect ?? null;
        try {
          const width = Math.round(state.size.width * scale);
          const height = Math.round(state.size.height * scale);
          state.gl.setPixelRatio(1);
          state.gl.setSize(width, height, false);
          if (perspective) {
            perspective.aspect = width / height;
            perspective.updateProjectionMatrix();
          }
          state.gl.render(state.scene, state.camera);
          return state.gl.domElement.toDataURL("image/png");
        } finally {
          state.gl.setPixelRatio(previousRatio);
          state.gl.setSize(state.size.width, state.size.height, false);
          if (perspective && previousAspect !== null) {
            perspective.aspect = previousAspect;
            perspective.updateProjectionMatrix();
          }
          state.gl.render(state.scene, state.camera);
        }
      },

      recordTurntable: async (seconds = 4, outputWidth?: number) => {
        const canvas = live.current.gl.domElement;
        const rig = rigRef.current;
        const model = modelRef.current;
        const durationMs = Math.max(800, seconds * 1000);

        rig.baseY = model?.rotation.y ?? 0;
        rig.start = performance.now();
        rig.duration = durationMs;
        rig.spinning = true;

        try {
          try {
            const blob = await recordMp4(canvas, durationMs, mp4Ref, outputWidth);
            if (blob) return blob;
          } catch {
            // Codificação indisponível/ falhou: grava com MediaRecorder.
          }
          return await recordMediaRecorder(canvas, durationMs);
        } finally {
          rig.spinning = false;
          if (model) model.rotation.y = rig.baseY;
        }
      },

      exportGLB: async () => {
        const target = modelRef.current;
        if (!target) throw new Error("Modelo 3D indisponível.");
        const exporter = new GLTFExporter();
        const result = await exporter.parseAsync(target, { binary: true });
        if (!(result instanceof ArrayBuffer)) throw new Error("Não foi possível gerar o arquivo GLB.");
        return new Blob([result], { type: "model/gltf-binary" });
      },
    };

    handleRef.current = handle;
    return () => {
      if (handleRef.current === handle) handleRef.current = null;
    };
  }, [handleRef, modelRef, rigRef, mp4Ref, requestFrame]);

  return null;
}

/** Par para (width × height) H.264. */
function even(value: number): number {
  return Math.max(2, Math.floor(value / 2) * 2);
}

/** String de codec H.264 com nível compatível com a resolução. */
function pickAvcCodec(width: number, height: number): string {
  const macroblocks = Math.ceil(width / 16) * Math.ceil(height / 16);
  if (macroblocks <= 3600) return "avc1.64001e"; // High@3.0 — até 1280x720@30
  if (macroblocks <= 7200) return "avc1.64001f"; // High@3.1
  if (macroblocks <= 8192) return "avc1.640028"; // High@4.0 — 1920x1080@30
  return "avc1.640033"; // High@5.1 — até 4K
}

/** Bitrate de vídeo proporcional à resolução (2.5–14 Mbps). */
function pickBitrate(width: number, height: number, fps: number): number {
  return Math.min(14_000_000, Math.max(2_500_000, Math.round(width * height * fps * 0.1)));
}

/** Grava o canvas como MP4 (WebCodecs + mp4-muxer); null se indisponível. */
async function recordMp4(
  canvas: HTMLCanvasElement,
  durationMs: number,
  mp4Ref: React.RefObject<Mp4Recorder | null>,
  outputWidth?: number,
): Promise<Blob | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;

  const nativeWidth = even(canvas.width);
  const nativeHeight = even(canvas.height);
  let width = nativeWidth;
  let height = nativeHeight;
  let captureCanvas: HTMLCanvasElement | undefined;
  let captureCtx: CanvasRenderingContext2D | null = null;

  // Resolução de saída maior que a tela: desenha em um canvas auxiliar
  // mantendo a proporção original antes de codificar cada quadro.
  if (outputWidth && outputWidth > nativeWidth) {
    width = even(outputWidth);
    height = even(Math.max(2, Math.round((outputWidth * nativeHeight) / nativeWidth)));
    captureCanvas = document.createElement("canvas");
    captureCanvas.width = width;
    captureCanvas.height = height;
    captureCtx = captureCanvas.getContext("2d");
    if (!captureCtx) {
      captureCanvas = undefined;
      width = nativeWidth;
      height = nativeHeight;
    }
  }

  if (width < 16 || height < 16) return null;

  const fps = 30;
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: "avc", width, height, frameRate: fps },
    fastStart: "in-memory",
    firstTimestampBehavior: "offset",
  });

  let recorder: Mp4Recorder | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => recorder?.muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      if (recorder && !recorder.settled) {
        recorder.settled = true;
        mp4Ref.current = null;
        recorder.reject(err instanceof Error ? err : new Error("Falha na codificação do vídeo."));
      }
    },
  });

  try {
    encoder.configure({
      codec: pickAvcCodec(width, height),
      width,
      height,
      bitrate: pickBitrate(width, height, fps),
      framerate: fps,
    });
  } catch {
    encoder.close();
    return null;
  }

  return new Promise<Blob>((resolve, reject) => {
    recorder = {
      encoder,
      muxer,
      start: performance.now(),
      durationMs,
      fps,
      nextFrameAt: 0,
      frames: 0,
      resolve,
      reject,
      settled: false,
      captureCanvas,
      captureCtx: captureCtx ?? undefined,
    };
    mp4Ref.current = recorder;
  });
}

/** Finaliza o MP4: espera a fila do encoder e monta o arquivo. */
async function finalizeMp4(recorder: Mp4Recorder): Promise<void> {
  if (recorder.settled) return;
  try {
    await recorder.encoder.flush();
    recorder.muxer.finalize();
    if (!recorder.settled) {
      recorder.settled = true;
      recorder.resolve(new Blob([recorder.muxer.target.buffer], { type: "video/mp4" }));
    }
  } catch (err) {
    if (!recorder.settled) {
      recorder.settled = true;
      recorder.reject(err instanceof Error ? err : new Error("Falha ao finalizar o MP4."));
    }
  } finally {
    try {
      recorder.encoder.close();
    } catch {
      // Encoder já encerrado.
    }
  }
}

/** Primeiro MIME de vídeo suportado (MP4 primeiro, WebM como reserva). */
function pickRecorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "video/mp4;codecs=avc1.42E01E",
    "video/mp4;codecs=avc1",
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // Ignora candidatos inválidos.
    }
  }
  return "";
}

/** Fallback de gravação via MediaRecorder (MP4 ou WebM conforme o navegador). */
async function recordMediaRecorder(canvas: HTMLCanvasElement, durationMs: number): Promise<Blob> {
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
    throw new Error("Seu navegador não suporta gravação de vídeo.");
  }

  const mimeType = pickRecorderMime();
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(
    stream,
    mimeType ? { mimeType, videoBitsPerSecond: 8_000_000 } : undefined,
  );
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  const finished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || "video/webm" }));
    recorder.onerror = () => reject(new Error("Falha ao gravar o vídeo do mockup."));
  });

  recorder.start(250);
  await new Promise((resolve) => window.setTimeout(resolve, durationMs + 300));
  if (recorder.state !== "inactive") recorder.stop();
  stream.getTracks().forEach((track) => track.stop());

  const blob = await finished;
  if (blob.size === 0) throw new Error("A gravação ficou vazia. Tente novamente.");
  return blob;
}

/**
 * Cena 3D do mockup: WebGL com órbita, iluminação de estúdio e a
 * mesma arte composta do palco 2D aplicada como textura.
 */
export function MockupScene({ mockup, artwork, stageBg, handleRef }: Props) {
  const modelRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const groundRef = useRef<THREE.Mesh>(null);
  const rigRef = useRef<SpinRig>({ spinning: false, start: 0, duration: 1, baseY: 0 });
  const mp4Ref = useRef<Mp4Recorder | null>(null);
  const [frameNonce, setFrameNonce] = useState(0);
  const requestFrame = useCallback(() => setFrameNonce((n) => n + 1), []);
  const frameKey = `${mockup.id}#${frameNonce}`;
  useShadowCaster(modelRef, [frameKey]);

  // Encerra gravação pendente se a cena for desmontada.
  useEffect(
    () => () => {
      const pending = mp4Ref.current;
      if (pending && !pending.settled) {
        pending.settled = true;
        pending.reject(new Error("A cena 3D foi fechada durante a gravação."));
        try {
          pending.encoder.close();
        } catch {
          // Encoder já encerrado.
        }
      }
      mp4Ref.current = null;
    },
    [],
  );

  return (
    <div
      data-testid="scene-3d"
      className={`relative flex min-h-[440px] min-w-0 flex-1 items-center justify-center overflow-hidden p-4 sm:p-6 lg:p-8 ${
        stageBg === "transparent" ? "bg-checker" : "bg-slate-100"
      }`}
    >
      <div className="absolute inset-0">
        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
          camera={{ fov: 35, near: 0.05, far: 200, position: [1.2, 0.9, 2.6] }}
          fallback={
            <div className="flex h-full items-center justify-center p-6 text-center text-sm font-semibold text-slate-500">
              WebGL não está disponível neste navegador.
            </div>
          }
        >
          <RendererConfig />
          <StageBackground stageBg={stageBg} />
          {stageBg !== "transparent" ? <StudioBackdrop /> : null}
          <StudioLighting />
          <OrbitRig controlsRef={controlsRef} />
          {/* Piso invisível que recebe a sombra de contato. */}
          <mesh ref={groundRef} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[24, 24]} />
            <shadowMaterial transparent opacity={0.16} />
          </mesh>
          <group ref={modelRef}>
            <MockupModel mockup={mockup} artwork={artwork} />
          </group>
          <Framing modelRef={modelRef} controlsRef={controlsRef} groundRef={groundRef} frameKey={frameKey} />
          <SceneRuntime
            modelRef={modelRef}
            controlsRef={controlsRef}
            rigRef={rigRef}
            mp4Ref={mp4Ref}
          />
          <SceneBridge
            handleRef={handleRef}
            modelRef={modelRef}
            rigRef={rigRef}
            mp4Ref={mp4Ref}
            requestFrame={requestFrame}
          />
        </Canvas>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-slate-500 shadow-sm backdrop-blur">
        Arraste para girar · role para zoom
      </p>
    </div>
  );
}
