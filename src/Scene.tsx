import { Suspense, useMemo, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  useGLTF,
  PerformanceMonitor,
} from "@react-three/drei";
import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration,
} from "@react-three/postprocessing";
import * as T from "three";
import { colors, motorcycle } from "./bike";
export const drive = {
  scroll: 0,
  whip: 0,
  intro: 0,
  yaw: 0,
  pitch: 0,
  zoom: 1,
  autoRotate: false,
  dragging: false,
  lightsOn: true,
};
export const customModels: (string | null)[] = [null, null, null, null];
export function useBikeModel(url: string) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const obj = scene.clone(true),
      bounds = new T.Box3().setFromObject(obj),
      center = bounds.getCenter(new T.Vector3());
    obj.position.sub(center);
    obj.position.y += center.y - bounds.min.y;
    const root = new T.Group();
    root.add(obj);
    root.scale.setScalar(4.22 / bounds.getSize(new T.Vector3()).x);
    return root;
  }, [scene]);
}
function Imported({ url, paint }: { url: string; paint: number }) {
  const group = useBikeModel(url);
  useEffect(() => {
    const originals = new Map<T.Mesh, T.Material>();
    group.traverse((child) => {
      if (
        child instanceof T.Mesh &&
        child.material instanceof T.MeshStandardMaterial &&
        /^paint/i.test(child.material.name)
      ) {
        originals.set(child, child.material);
        child.material = child.material.clone();
        child.material.color.set(colors[paint]);
        child.material.roughness = paint === 0 ? 0.52 : 0.22;
      }
    });
    return () =>
      originals.forEach((mat, mesh) => {
        (mesh.material as T.Material).dispose();
        mesh.material = mat;
      });
  }, [paint, group]);
  return <primitive object={group} />;
}
type Props = { model: number; paint: number; light: number };
const rims = ["#ff1d0b", "#43baff", "#ff9d37"];
function Machine({ model, paint }: Props) {
  const bike = useMemo(() => motorcycle(model, paint), [model, paint]);
  useEffect(
    () => () =>
      bike.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      }),
    [bike],
  );
  useFrame(() =>
    bike.children.forEach((o) => {
      if (o instanceof T.Mesh && o.material.name === "ignition")
        o.material.color.setScalar(
          drive.lightsOn ? Math.max(0.02, 5 * (drive.intro - 0.42) * 2) : 0.02,
        );
    }),
  );
  return customModels[model] ? (
    <Suspense fallback={<primitive object={bike} />}>
      <Imported paint={paint} url={customModels[model]!} />
    </Suspense>
  ) : (
    <primitive object={bike} />
  );
}
const spline = (...points: number[][]) =>
  new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
const positions = spline(
  [-3.72, 1.58, 6.35],
  [0.98, 1.05, 2.95],
  [0, 1.21, 7.67],
  [1.42, 3.2, 0.28],
  [-3.4, 2.01, 6.75],
);
const targets = spline(
  [0, 1.04, 0],
  [0.18, 0.84, 0.22],
  [0, 1.04, 0],
  [-0.94, 1.99, 0],
  [0, 1.04, 0],
);
const anchors = [
  new T.Vector3(-0.16, 1.07, 0.37),
  new T.Vector3(-0.14, 0.78, 0.35),
  new T.Vector3(0.3, 0.62, 0.33),
];
function Rig({ light, model }: Props) {
  const { camera, size } = useThree(),
    key = useRef<T.PointLight>(null!),
    rim = useRef<T.PointLight>(null!);
  const scratch = useMemo(
    () => ({
      pos: new T.Vector3(),
      look: new T.Vector3(),
      up: new T.Vector3(0, 1, 0),
      sph: new T.Spherical(),
      proj: new T.Vector3(),
    }),
    [],
  );
  const lineCache = useRef<{
    elements: (HTMLElement | null)[];
    rects: (DOMRect | null)[];
    wasActive: boolean;
    dirty: boolean;
  }>({
    elements: [null, null, null],
    rects: [null, null, null],
    wasActive: false,
    dirty: true,
  });
  useEffect(() => {
    const markDirty = () => {
      lineCache.current.dirty = true;
    };
    window.addEventListener("resize", markDirty);
    return () => window.removeEventListener("resize", markDirty);
  }, []);
  useEffect(() => {
    lineCache.current.dirty = true;
  }, [size.width, size.height]);
  useFrame(({ clock }, delta) => {
    const { pos, look, up, sph, proj } = scratch;
    const s = drive.scroll,
      t = clock.elapsedTime,
      small = size.width / size.height < 1.08;
    const orbit = T.MathUtils.smoothstep(s, 3.5, 4);
    if (drive.autoRotate && !drive.dragging && orbit > 0.01) {
      drive.yaw += Math.min(delta, 0.05) * 0.35 * orbit;
    }
    drive.zoom = T.MathUtils.clamp(drive.zoom, 0.65, 1.45);
    positions.getPoint(s / 4, pos);
    targets.getPoint(s / 4, look);
    const offset = pos.sub(look);
    sph.setFromVector3(offset);
    sph.theta +=
      drive.yaw * orbit + drive.whip * 0.94 + Math.sin(t * 0.38) * 0.017;
    sph.phi = T.MathUtils.clamp(sph.phi + drive.pitch * orbit, 0.28, 1.69);
    const a = size.width / size.height;
    sph.radius *=
      1 +
      (1 - drive.intro) * 0.36 +
      Math.abs(drive.whip) * 0.25 +
      orbit * (drive.zoom - 1);
    const wide =
      1 -
      T.MathUtils.smoothstep(s, 0, 0.88) +
      Math.exp(-((s - 2) ** 2) * 6) +
      orbit;
    const framing = Math.min(1, wide);
    sph.radius *= 1 + Math.max(0, (small ? 1.05 : 1.69) / a - 1) * framing;
    if (small) sph.radius += Math.max(0, 0.86 / a - 1) * (1 - framing) * 1.95;
    sph.radius *= 1 + 0.066 * orbit;
    camera.position.copy(offset.setFromSpherical(sph)).add(look);
    camera.up.copy(up);
    camera.lookAt(look);
    const cam = camera as T.PerspectiveCamera;
    const shift =
      0.174 * (1 - T.MathUtils.smoothstep(s, 0, 0.9)) +
      0.174 * Math.exp(-((s - 1) ** 2) * 9) +
      0.165 * orbit +
      0.15 * Math.exp(-((s - 2) ** 2) * 8) +
      0.117 * Math.exp(-((s - 3) ** 2) * 8);
    cam.setViewOffset(
      size.width,
      size.height,
      small ? 0 : -size.width * shift,
      small ? -size.height * (0.063 + 0.058 * orbit) : size.height * 0.009,
      size.width,
      size.height,
    );
    if (s > 0.48 && s < 1.52 && !small) {
      const cache = lineCache.current;
      if (!cache.wasActive) {
        cache.wasActive = true;
        cache.dirty = true;
      }
      camera.updateMatrixWorld();
      for (let i = 0; i < anchors.length; i++) {
        let line = cache.elements[i];
        if (!line || !line.isConnected) {
          line = document.getElementById("line" + i);
          cache.elements[i] = line;
          cache.rects[i] = line ? line.getBoundingClientRect() : null;
        } else if (cache.dirty) {
          cache.rects[i] = line.getBoundingClientRect();
        }
        const rect = cache.rects[i];
        if (!line || !rect) continue;
        proj.copy(anchors[i]).project(camera);
        const dx = ((1 + proj.x) * size.width) / 2 - rect.x,
          dy = ((1 - proj.y) * size.height) / 2 - rect.y;
        line.style.setProperty("--w", Math.hypot(dx, dy) + "px");
        line.style.setProperty("--rot", Math.atan2(dy, dx) + "rad");
      }
      cache.dirty = false;
    } else {
      lineCache.current.wasActive = false;
    }
    key.current.position.set(
      -5 + drive.intro * 5 + Math.sin(t * 0.7) * 2.7,
      4,
      2.7,
    );
    key.current.intensity = drive.intro * 27;
    rim.current.position.set(1.7 + Math.cos(t * 0.6), 2.36, -1.72);
    rim.current.intensity = 21 + Math.abs(drive.whip) * 95;
  });
  return (
    <>
      <pointLight ref={key} />
      <pointLight ref={rim} color={rims[light]} />
      <directionalLight
        position={[-4, 5, 2]}
        color={light === 2 ? "#ffcb88" : "#e4ecff"}
        intensity={1.5}
      />
      <pointLight
        position={[-2, 0.43, 0.34]}
        intensity={model === 3 ? 2 : 0.62}
        color={model === 3 ? "cyan" : rims[light]}
      />
    </>
  );
}
const mobile =
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: coarse)").matches;
const floorNormalScale = new T.Vector2(0.27, 0.24);
function Studio({ light, limited }: Props & { limited: boolean }) {
  const low = useThree((s) => s.size.width < 850);
  const maps = useMemo(() => {
    const data = new Uint8Array(512 * 512 * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 110 + Math.random() * 36;
      data[i + 1] = 94 + Math.random() * 68;
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
    const tex = new T.DataTexture(data, 512, 512);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(22, 22);
    tex.needsUpdate = true;
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    let ctx = c.getContext("2d")!,
      g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#000");
    g.addColorStop(0.49, "#000b");
    g.addColorStop(1, "#0000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const fade = document.createElement("canvas");
    fade.width = fade.height = 512;
    const f = fade.getContext("2d")!,
      fall = f.createRadialGradient(256, 256, 19, 256, 256, 90);
    fall.addColorStop(0, "white");
    fall.addColorStop(0.38, "#eee");
    fall.addColorStop(1, "black");
    f.fillStyle = fall;
    f.fillRect(0, 0, 512, 512);
    return {
      tex,
      shadow: new T.CanvasTexture(c),
      fade: new T.CanvasTexture(fade),
    };
  }, []);
  useEffect(
    () => () => {
      maps.tex.dispose();
      maps.shadow.dispose();
      maps.fade.dispose();
    },
    [maps],
  );
  return (
    <>
      <fogExp2 attach="fog" args={["#101015", 0.034]} />
      <Environment
        key={light}
        resolution={128}
        frames={1}
        environmentIntensity={0.64}
      >
        <Lightformer
          position={[0, 6, 0]}
          rotation-x={Math.PI / 2}
          scale={[10, 3, 1]}
          intensity={5}
        />
        <Lightformer position={[0, 3, 5]} scale={[12, 1, 1]} intensity={2} />
        <Lightformer
          position={[-5, 2, 0]}
          rotation-y={Math.PI / 2}
          scale={[2, 7, 1]}
          intensity={4}
        />
        <Lightformer
          position={[0, 1, -5]}
          scale={[10, 1, 1]}
          intensity={4}
          color={rims[light]}
        />
      </Environment>
      <mesh rotation-x={-Math.PI / 2} renderOrder={-2} position-y={-0.012}>
        <planeGeometry args={[80, 80]} />
        {limited ? (
          <meshStandardMaterial
            transparent
            alphaMap={maps.fade}
            depthWrite={false}
            color="#2c2b30"
            metalness={0.55}
            roughness={0.35}
            normalMap={maps.tex}
            normalScale={floorNormalScale}
          />
        ) : (
          <MeshReflectorMaterial
            transparent
            alphaMap={maps.fade}
            depthWrite={false}
            resolution={low || mobile ? 256 : 512}
            blur={low || mobile ? [0, 0] : [160, 48]}
            mixBlur={1.3}
            mixStrength={3.2}
            mirror={0.58}
            color="#39383c"
            metalness={0.43}
            roughness={0.52}
            normalMap={maps.tex}
            normalScale={floorNormalScale}
          />
        )}
      </mesh>
      {[-1.46, 0, 1.46].map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x, -0.004, 0]}>
          <planeGeometry args={x ? [1.12, 0.57] : [6, 2.4]} />
          <meshBasicMaterial transparent map={maps.shadow} depthWrite={false} />
        </mesh>
      ))}
      <Dust light={light} />
    </>
  );
}
function Dust({ light }: { light: number }) {
  const ref = useRef<T.InstancedMesh>(null!);
  const points = useMemo(
    () =>
      Array.from({ length: mobile ? 100 : 230 }, () => [
        Math.random() * 14 - 7,
        Math.random() * 6,
        Math.random() * 5 - 4,
        Math.random() * 0.004,
      ]),
    [],
  );
  const o = useMemo(() => new T.Object3D(), []);
  useFrame(({ clock }) => {
    points.forEach(([x, y, z, r], i) => {
      o.position.set(
        x + Math.sin(clock.elapsedTime * 0.26 + i) * 0.25,
        (y + clock.elapsedTime * (light === 1 ? -2 : 0.046) + 600) % 6,
        z,
      );
      o.scale.set(r, r * (light === 1 ? 21 : 1), r);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, points.length]}
      frustumCulled={false}
    >
      <octahedronGeometry />
      <meshBasicMaterial color={rims[light]} transparent opacity={0.64} />
    </instancedMesh>
  );
}
const aberration = new T.Vector2(0.00038, 0.00029);
export default function Scene(props: Props & { visible: boolean }) {
  const [limited, setLimited] = useState(false);
  return (
    <Canvas
      frameloop={props.visible ? "always" : "never"}
      dpr={limited ? 1 : mobile ? [1, 1.5] : [1, 2]}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      }}
      camera={{ fov: 31, near: 0.04, far: 70 }}
    >
      <PerformanceMonitor
        onDecline={() => setLimited(true)}
        flipflops={1}
        onFallback={() => setLimited(true)}
      />
      <Rig {...props} />
      <Machine {...props} />
      <Studio {...props} limited={limited} />
      {!(mobile || limited) && (
        <EffectComposer multisampling={4}>
          <Bloom intensity={0.47} luminanceThreshold={1} mipmapBlur />
          <Vignette darkness={0.54} offset={0.32} />
          <ChromaticAberration offset={aberration} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
