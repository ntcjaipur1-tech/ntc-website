import { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, useGLTF, Html, Center } from "@react-three/drei";
import * as THREE from "three";
import { Maximize2, Minimize2, RotateCcw, ZoomIn, ZoomOut, Pause, Play, Box, Image as ImageIcon, Sun } from "lucide-react";
import { SHAPES } from "./ProceduralModels";
import { fileUrl } from "@/lib/api";

const hasWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
};

class ViewerBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const GLBModel = ({ url }) => {
  const { scene } = useGLTF(url);
  const obj = useMemo(() => {
    const s = scene.clone(true);
    const box = new THREE.Box3().setFromObject(s);
    const size = box.getSize(new THREE.Vector3());
    const scale = 2.8 / Math.max(size.x, size.y, size.z || 1);
    s.scale.setScalar(scale);
    const b2 = new THREE.Box3().setFromObject(s);
    const c = b2.getCenter(new THREE.Vector3());
    s.position.set(-c.x, -b2.min.y, -c.z);
    s.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return s;
  }, [scene]);
  return <primitive object={obj} />;
};

const Wireframe = ({ on, children }) => {
  const ref = useRef();
  useEffect(() => {
    ref.current?.traverse((o) => {
      if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.wireframe = on; });
    });
  }, [on, children]);
  return <group ref={ref}>{children}</group>;
};

const Loader = () => <Html center><div className="font-mono text-xs text-[color:var(--ntc-sky)] whitespace-nowrap">Loading 3D model…</div></Html>;

const ToolBtn = ({ onClick, label, testid, active, children }) => (
  <button type="button" onClick={onClick} title={label} aria-label={label} data-testid={testid}
    className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${active ? "bg-[color:var(--ntc-sky)] text-[#061334] border-transparent" : "border-white/10 bg-[#061334]/70 text-slate-200 hover:border-[color:var(--ntc-sky)] hover:text-white"}`}>
    {children}
  </button>
);

export const ProductViewer = ({ product, shape }) => {
  const wrap = useRef();
  const controls = useRef();
  const [webgl] = useState(hasWebGL);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState(webgl && !(product?.category === "industrial-lighting" && !product?.model_3d && product?.images?.length) ? "3d" : "photo");
  const [auto, setAuto] = useState(true);
  const [wire, setWire] = useState(false);
  const [bright, setBright] = useState(true);
  const [full, setFull] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const images = product.images || [];
  const glb = product.model_3d ? fileUrl(product.model_3d) : null;
  const Shape = SHAPES[shape] || SHAPES.box;

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const zoom = (f) => {
    const c = controls.current;
    if (!c) return;
    const off = c.object.position.clone().sub(c.target).multiplyScalar(f);
    if (off.length() < 3 || off.length() > 12) return;
    c.object.position.copy(c.target).add(off);
    c.update();
  };
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen?.());
  const show3d = mode === "3d" && webgl && !failed;

  return (
    <div ref={wrap} data-testid="product-3d-viewer" className={`relative overflow-hidden rounded-3xl border border-[rgba(98,196,236,0.18)] bg-[radial-gradient(ellipse_at_50%_30%,#173074_0%,#081738_55%,#04102b_100%)] ${full ? "h-screen w-screen rounded-none" : "aspect-square lg:aspect-[1/1.02]"}`}>
      <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
      {show3d ? (
        <ViewerBoundary onFail={() => setFailed(true)}>
          <Canvas shadows dpr={[1, 2]} camera={{ position: shape === "light" ? [5.6, 3.6, 6.2] : [5, 3.2, 5.6], fov: 38 }} data-testid="product-3d-canvas" className="!absolute inset-0">
            <ambientLight intensity={bright ? 0.55 : 0.25} />
            <hemisphereLight args={["#bcd8ff", "#0c1d4a", bright ? 0.6 : 0.3]} />
            <spotLight position={[5, 8, 5]} angle={0.45} penumbra={0.7} intensity={bright ? 95 : 50} castShadow shadow-mapSize={[1024, 1024]} />
            <pointLight position={[-4, 2.5, -3]} color="#62c4ec" intensity={bright ? 40 : 25} />
            <pointLight position={[4, 1.5, -4]} color="#a866ac" intensity={bright ? 25 : 15} />
            <Suspense fallback={<Loader />}>
              <group position={[0, shape === "light" ? -1.6 : -0.9, 0]}>
                <Wireframe on={wire}>{glb ? <GLBModel url={glb} /> : <Center disableY><Shape /></Center>}</Wireframe>
                <ContactShadows position={[0, -0.01, 0]} opacity={0.65} scale={9} blur={2.6} far={4} color="#000814" />
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
                  <ringGeometry args={[2.3, 2.34, 96]} />
                  <meshBasicMaterial color="#62c4ec" transparent opacity={0.45} toneMapped={false} />
                </mesh>
              </group>
            </Suspense>
            <OrbitControls ref={controls} makeDefault autoRotate={auto} autoRotateSpeed={1.4} enablePan={false} enableDamping minDistance={3} maxDistance={12} maxPolarAngle={Math.PI / 1.9} target={[0, 0, 0]} />
          </Canvas>
        </ViewerBoundary>
      ) : (
        <div data-testid="product-image-fallback" className="absolute inset-0 flex items-center justify-center p-10">
          {images.length ? <img src={fileUrl(images[imgIdx])} alt={product.name} className="max-h-full max-w-full object-contain" /> :
            <div className="text-center text-sm text-[color:var(--ntc-muted)]"><ImageIcon className="mx-auto mb-3 h-10 w-10 text-[color:var(--ntc-sky)]/70" />{webgl ? "No product photos uploaded yet." : "3D viewing is not supported on this device."}</div>}
        </div>
      )}

      <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-[#061334]/70 border border-white/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-[color:var(--ntc-sky)]">
        <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--ntc-sky)] animate-pulse" />
        {show3d ? (glb ? "Interactive 3D model" : "Representative 3D model") : "Product photos"}
      </div>

      <div className="absolute right-4 top-4 flex gap-2">
        {webgl && !failed && <ToolBtn testid="viewer-mode-3d" label="3D view" active={mode === "3d"} onClick={() => setMode("3d")}><Box className="h-4 w-4" /></ToolBtn>}
        <ToolBtn testid="viewer-mode-photo" label="Photos" active={!show3d} onClick={() => setMode("photo")}><ImageIcon className="h-4 w-4" /></ToolBtn>
        <ToolBtn testid="viewer-fullscreen-button" label={full ? "Exit fullscreen" : "Fullscreen"} onClick={toggleFull}>{full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</ToolBtn>
      </div>

      {show3d ? (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 rounded-xl bg-[#061334]/60 backdrop-blur-md border border-white/10 p-1.5">
          <ToolBtn testid="viewer-autorotate-button" label={auto ? "Pause rotation" : "Auto rotate"} active={auto} onClick={() => setAuto(!auto)}>{auto ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</ToolBtn>
          <ToolBtn testid="viewer-zoom-in-button" label="Zoom in" onClick={() => zoom(0.82)}><ZoomIn className="h-4 w-4" /></ToolBtn>
          <ToolBtn testid="viewer-zoom-out-button" label="Zoom out" onClick={() => zoom(1.22)}><ZoomOut className="h-4 w-4" /></ToolBtn>
          <ToolBtn testid="viewer-wireframe-button" label="Wireframe" active={wire} onClick={() => setWire(!wire)}><Box className="h-4 w-4" strokeDasharray="2 2" /></ToolBtn>
          <ToolBtn testid="viewer-light-button" label="Lighting" active={bright} onClick={() => setBright(!bright)}><Sun className="h-4 w-4" /></ToolBtn>
          <ToolBtn testid="viewer-reset-button" label="Reset view" onClick={() => controls.current?.reset()}><RotateCcw className="h-4 w-4" /></ToolBtn>
        </div>
      ) : images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {images.map((im, i) => (
            <button key={im} data-testid={`viewer-thumb-${i}`} onClick={() => setImgIdx(i)} className={`h-14 w-14 rounded-lg overflow-hidden border bg-[#061334] ${i === imgIdx ? "border-[color:var(--ntc-sky)]" : "border-white/10"}`}>
              <img src={fileUrl(im)} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}
      {show3d && <div className="pointer-events-none absolute bottom-[72px] left-1/2 -translate-x-1/2 font-mono text-[10px] text-slate-400 whitespace-nowrap">Drag to rotate · Scroll / pinch to zoom</div>}
    </div>
  );
};
