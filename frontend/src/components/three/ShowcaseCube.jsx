import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, Environment, Lightformer, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { fileUrl } from "@/lib/api";

const S = 2.6;
const FACES = [
  { n: [0, 0, 1], p: [0, 0, S / 2 + 0.002], r: [0, 0, 0] },
  { n: [1, 0, 0], p: [S / 2 + 0.002, 0, 0], r: [0, Math.PI / 2, 0] },
  { n: [0, 0, -1], p: [0, 0, -S / 2 - 0.002], r: [0, Math.PI, 0] },
  { n: [-1, 0, 0], p: [-S / 2 - 0.002, 0, 0], r: [0, -Math.PI / 2, 0] },
  { n: [0, 1, 0], p: [0, S / 2 + 0.002, 0], r: [-Math.PI / 2, 0, 0] },
  { n: [0, -1, 0], p: [0, -S / 2 - 0.002, 0], r: [Math.PI / 2, 0, 0] },
];

const wrap = (ctx, text, x, y, maxW, lh, maxLines) => {
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lh);
      line = w; lines++;
      if (lines >= maxLines - 1) { ctx.fillText(`${line}${words.indexOf(w) < words.length - 1 ? "…" : ""}`, x, y + lines * lh); return; }
    } else line = t;
  }
  ctx.fillText(line, x, y + lines * lh);
};

function makeTexture(product, onReady) {
  const c = document.createElement("canvas");
  c.width = c.height = 768;
  const ctx = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = (img) => {
    const g = ctx.createLinearGradient(0, 0, 0, 768);
    g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#eef2f8");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 768, 768);
    ctx.fillStyle = "#1e5bd8"; ctx.fillRect(0, 0, 768, 8);
    ctx.font = "600 22px 'JetBrains Mono', monospace"; ctx.fillStyle = "#1e5bd8";
    ctx.fillText((product.category_name || "").toUpperCase(), 44, 64);
    ctx.textAlign = "right"; ctx.fillStyle = "#64748b";
    ctx.fillText((product.brand_name || "").toUpperCase(), 724, 64); ctx.textAlign = "left";
    if (img) {
      const box = { x: 70, y: 96, w: 628, h: 430 };
      const k = Math.min(box.w / img.width, box.h / img.height);
      const w = img.width * k, h = img.height * k;
      ctx.drawImage(img, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
    }
    ctx.fillStyle = "#0a1a3a"; ctx.fillRect(0, 568, 768, 200);
    ctx.fillStyle = "#5cc8f0"; ctx.font = "500 22px 'JetBrains Mono', monospace";
    ctx.fillText(product.model || "", 44, 618);
    ctx.fillStyle = "#ffffff"; ctx.font = "600 38px Outfit, sans-serif";
    wrap(ctx, product.name, 44, 670, 680, 46, 2);
    tex.needsUpdate = true;
    onReady?.();
  };
  draw(null);
  if (product.images?.[0]) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => draw(img);
    img.src = fileUrl(product.images[0]);
  }
  return tex;
}

const Cube = ({ products, drag, onSelect, onHover }) => {
  const group = useRef();
  const mats = useRef([]);
  const { camera } = useThree();
  const textures = useMemo(() => products.map((p) => makeTexture(p)), [products]);
  const slots = useRef(FACES.map((_, i) => ({ idx: i % products.length, hidden: false })));
  const next = useRef(FACES.length);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const normal = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  useEffect(() => {
    slots.current.forEach((s, i) => { if (mats.current[i]) { mats.current[i].map = textures[s.idx]; mats.current[i].needsUpdate = true; } });
  }, [textures]);

  useFrame((state, dt) => {
    const g = group.current, d = drag.current;
    if (!g) return;
    if (!d.active) {
      d.vx *= 0.94; d.vy *= 0.94;
      d.vx += (0.0045 - d.vx) * 0.02;
      g.rotation.x += (Math.sin(state.clock.elapsedTime * 0.35) * 0.32 - g.rotation.x) * 0.012;
    }
    g.rotation.y += d.vx;
    g.rotation.x = THREE.MathUtils.clamp(g.rotation.x + d.vy, -1.25, 1.25);
    d.vy *= d.active ? 0 : 0.9;
    if (products.length <= FACES.length) return;
    const camDir = tmp.copy(camera.position).normalize();
    FACES.forEach((f, i) => {
      const nrm = normal.set(...f.n).applyQuaternion(g.quaternion);
      const dot = nrm.dot(camDir);
      const s = slots.current[i];
      if (dot < -0.55 && !s.hidden) {
        s.hidden = true;
        const shown = new Set(slots.current.map((x) => x.idx));
        let k = next.current % products.length, guard = 0;
        while (shown.has(k) && guard++ < products.length) k = ++next.current % products.length;
        next.current++;
        s.idx = k;
        if (mats.current[i]) { mats.current[i].map = textures[k]; mats.current[i].needsUpdate = true; }
      } else if (dot > 0.2) s.hidden = false;
    });
  });

  return (
    <group ref={group} rotation={[0.35, -0.6, 0]}>
      <RoundedBox args={[S, S, S]} radius={0.14} smoothness={5} castShadow>
        <meshPhysicalMaterial color="#dfe5ee" metalness={0.75} roughness={0.22} clearcoat={1} clearcoatRoughness={0.15} envMapIntensity={1.2} />
      </RoundedBox>
      {FACES.map((f, i) => (
        <mesh key={i} position={f.p} rotation={f.r}
          onPointerOver={(e) => { e.stopPropagation(); onHover(true); }} onPointerOut={() => onHover(false)}
          onClick={(e) => { e.stopPropagation(); if (drag.current.moved < 6) onSelect(products[slots.current[i].idx]); }}>
          <planeGeometry args={[S - 0.28, S - 0.28]} />
          <meshPhysicalMaterial ref={(m) => { mats.current[i] = m; }} map={textures[slots.current[i].idx]} roughness={0.35} metalness={0} clearcoat={0.6} clearcoatRoughness={0.2} envMapIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
};

export default function ShowcaseCube({ products, onSelect }) {
  const box = useRef();
  const drag = useRef({ active: false, x: 0, y: 0, vx: 0.0045, vy: 0, moved: 0 });
  const [visible, setVisible] = useState(true);
  const [hover, setHover] = useState(false);
  const mobile = typeof window !== "undefined" && window.innerWidth < 768;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);

  const down = (e) => { Object.assign(drag.current, { active: true, x: e.clientX, y: e.clientY, moved: 0 }); };
  const move = (e) => {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.vx = dx * 0.006; d.vy = dy * 0.006;
    d.x = e.clientX; d.y = e.clientY;
  };
  const up = () => { drag.current.active = false; };

  return (
    <div ref={box} data-testid="showcase-cube" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
      className={`relative h-full w-full select-none ${hover ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"}`} style={{ touchAction: "pan-y" }}>
      <Canvas dpr={mobile ? [1, 1.4] : [1, 2]} frameloop={visible ? "always" : "never"} camera={{ position: [0, 0.3, mobile ? 7.4 : 6.6], fov: 36 }} gl={{ antialias: true, powerPreference: "high-performance" }} shadows={!mobile} data-testid="showcase-cube-canvas">
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 7, 5]} intensity={1.7} castShadow={!mobile} shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-5, 1, 3]} intensity={18} color="#1e5bd8" />
        <pointLight position={[5, -2, -3]} intensity={12} color="#5cc8f0" />
        <Environment resolution={mobile ? 128 : 256} frames={1}>
          <Lightformer intensity={2.2} position={[0, 4, 3]} scale={[8, 2, 1]} />
          <Lightformer intensity={1.4} color="#9cc8ff" position={[-5, 1, -2]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer intensity={1.2} position={[5, 0, 2]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer intensity={0.8} color="#1e5bd8" position={[0, -4, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        </Environment>
        <Cube products={products} drag={drag} onSelect={onSelect} onHover={setHover} />
        <ContactShadows position={[0, -2.35, 0]} opacity={0.38} scale={10} blur={2.8} far={4.5} resolution={mobile ? 256 : 512} color="#0a1a3a" />
      </Canvas>
    </div>
  );
}
