import { RoundedBox } from "@react-three/drei";

const M = {
  shell: { color: "#d9dee8", metalness: 0.25, roughness: 0.45 },
  dark: { color: "#1b2235", metalness: 0.5, roughness: 0.4 },
  metal: { color: "#9aa6bb", metalness: 0.9, roughness: 0.25 },
  terminal: { color: "#2a3146", metalness: 0.3, roughness: 0.6 },
};
const Mat = ({ m }) => <meshStandardMaterial {...m} />;
const Glow = ({ c = "#5cc8f0", i = 2.2 }) => <meshStandardMaterial color={c} emissive={c} emissiveIntensity={i} toneMapped={false} />;

const Terminals = ({ count, y, z, width }) => (
  <group>
    {Array.from({ length: count }).map((_, i) => (
      <mesh key={i} position={[-width / 2 + (width / count) * (i + 0.5), y, z]} castShadow>
        <boxGeometry args={[(width / count) * 0.7, 0.12, 0.12]} />
        <Mat m={M.metal} />
      </mesh>
    ))}
  </group>
);

const PLC = () => (
  <group>
    <RoundedBox args={[2.4, 1.6, 1]} radius={0.06} position={[0, 0.8, 0]} castShadow receiveShadow><Mat m={M.shell} /></RoundedBox>
    <mesh position={[0, 0.8, 0.505]}><boxGeometry args={[2.1, 0.7, 0.02]} /><Mat m={M.dark} /></mesh>
    {Array.from({ length: 8 }).map((_, i) => (
      <mesh key={i} position={[-0.85 + i * 0.24, 0.95, 0.52]}><boxGeometry args={[0.08, 0.06, 0.02]} />{i % 3 === 0 ? <Glow c="#4ade80" /> : <Glow />}</mesh>
    ))}
    <mesh position={[-0.75, 0.65, 0.52]}><boxGeometry args={[0.5, 0.18, 0.02]} /><Glow c="#1e5bd8" i={1.2} /></mesh>
    <Terminals count={12} y={1.52} z={0.35} width={2.2} />
    <Terminals count={12} y={0.08} z={0.35} width={2.2} />
    <RoundedBox args={[0.7, 1.6, 1]} radius={0.05} position={[1.6, 0.8, 0]} castShadow><Mat m={M.shell} /></RoundedBox>
    <mesh position={[1.6, 0.8, 0.505]}><boxGeometry args={[0.5, 1.1, 0.02]} /><Mat m={M.dark} /></mesh>
    <mesh position={[0.2, -0.05, -0.2]}><boxGeometry args={[3.6, 0.1, 0.35]} /><Mat m={M.metal} /></mesh>
  </group>
);

const VFD = () => (
  <group>
    <RoundedBox args={[1.4, 2.4, 1.1]} radius={0.07} position={[0, 1.2, 0]} castShadow receiveShadow><Mat m={M.shell} /></RoundedBox>
    <mesh position={[0, 1.75, 0.56]}><boxGeometry args={[0.9, 0.9, 0.03]} /><Mat m={M.dark} /></mesh>
    <mesh position={[0, 1.95, 0.58]}><boxGeometry args={[0.6, 0.25, 0.02]} /><Glow /></mesh>
    {[[-0.2, 1.6], [0.2, 1.6], [-0.2, 1.42], [0.2, 1.42]].map(([x, y], i) => (
      <mesh key={i} position={[x, y, 0.59]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 0.03, 20]} /><Mat m={M.metal} /></mesh>
    ))}
    {Array.from({ length: 7 }).map((_, i) => (
      <mesh key={i} position={[0, 0.35 + i * 0.09, 0.56]}><boxGeometry args={[1.1, 0.03, 0.02]} /><Mat m={M.dark} /></mesh>
    ))}
    {Array.from({ length: 9 }).map((_, i) => (
      <mesh key={i} position={[-0.6 + i * 0.15, 1.2, -0.62]} castShadow><boxGeometry args={[0.05, 2.2, 0.18]} /><Mat m={M.metal} /></mesh>
    ))}
    <mesh position={[0, 0.06, 0.4]}><boxGeometry args={[1.42, 0.12, 0.3]} /><Glow c="#1e5bd8" i={0.8} /></mesh>
  </group>
);

const HMI = () => (
  <group rotation={[-0.08, 0, 0]}>
    <RoundedBox args={[3, 2.1, 0.35]} radius={0.08} position={[0, 1.1, 0]} castShadow receiveShadow><Mat m={M.dark} /></RoundedBox>
    <mesh position={[0, 1.15, 0.18]}><boxGeometry args={[2.6, 1.6, 0.02]} /><meshStandardMaterial color="#0b1f4d" emissive="#123a8a" emissiveIntensity={0.8} /></mesh>
    {[[-0.75, 1.45, 0.9, 0.5], [0.45, 1.45, 1.1, 0.5], [-0.3, 0.8, 1.8, 0.55]].map(([x, y, w, h], i) => (
      <mesh key={i} position={[x, y, 0.2]}><boxGeometry args={[w, h, 0.01]} /><Glow c={i === 1 ? "#b06fb5" : "#5cc8f0"} i={0.9} /></mesh>
    ))}
    <mesh position={[1.25, 0.8, 0.2]}><circleGeometry args={[0.16, 32]} /><Glow c="#4ade80" i={1.5} /></mesh>
    <mesh position={[0, 1.1, -0.35]} castShadow><boxGeometry args={[2.4, 1.6, 0.35]} /><Mat m={M.terminal} /></mesh>
  </group>
);

const Servo = () => (
  <group position={[0, 0.75, 0]} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow><cylinderGeometry args={[0.7, 0.7, 2.2, 48]} /><Mat m={M.dark} /></mesh>
    {Array.from({ length: 10 }).map((_, i) => (
      <mesh key={i} position={[0, -0.9 + i * 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.71, 0.025, 8, 48]} /><Mat m={M.metal} /></mesh>
    ))}
    <RoundedBox args={[1.6, 0.3, 1.6]} radius={0.05} position={[0, 1.25, 0]} castShadow><Mat m={M.metal} /></RoundedBox>
    <mesh position={[0, 1.75, 0]} castShadow><cylinderGeometry args={[0.14, 0.14, 0.7, 24]} /><Mat m={M.metal} /></mesh>
    <mesh position={[0, -1.12, 0]}><cylinderGeometry args={[0.55, 0.55, 0.06, 40]} /><Glow /></mesh>
    <RoundedBox args={[0.5, 0.6, 0.5]} radius={0.04} position={[0.85, -0.5, 0]} castShadow><Mat m={M.terminal} /></RoundedBox>
  </group>
);

const Sensor = () => (
  <group position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow><cylinderGeometry args={[0.35, 0.35, 2.4, 40]} /><Mat m={M.metal} /></mesh>
    {Array.from({ length: 22 }).map((_, i) => (
      <mesh key={i} position={[0, -1.05 + i * 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.355, 0.015, 6, 40]} /><Mat m={M.metal} /></mesh>
    ))}
    {[-0.3, 0.6].map((y, i) => (
      <mesh key={i} position={[0, y, 0]} castShadow><cylinderGeometry args={[0.5, 0.5, 0.16, 6]} /><Mat m={M.metal} /></mesh>
    ))}
    <mesh position={[0, 1.24, 0]}><cylinderGeometry args={[0.3, 0.3, 0.08, 40]} /><Glow c="#f97316" i={0.6} /></mesh>
    <mesh position={[0, -1.3, 0]}><cylinderGeometry args={[0.36, 0.36, 0.2, 40]} /><Glow /></mesh>
    <mesh position={[0, -1.8, 0]}><cylinderGeometry args={[0.12, 0.12, 0.8, 16]} /><Mat m={M.dark} /></mesh>
  </group>
);

const Relay = () => (
  <group>
    <RoundedBox args={[0.9, 1.6, 1.2]} radius={0.05} position={[0, 0.8, 0]} castShadow receiveShadow><Mat m={M.shell} /></RoundedBox>
    <mesh position={[0, 0.95, 0.61]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.08, 32]} /><Mat m={M.dark} /></mesh>
    <mesh position={[0, 1.08, 0.66]}><boxGeometry args={[0.04, 0.2, 0.02]} /><Glow /></mesh>
    <mesh position={[-0.2, 0.5, 0.61]}><boxGeometry args={[0.1, 0.06, 0.02]} /><Glow c="#4ade80" /></mesh>
    <mesh position={[0.2, 0.5, 0.61]}><boxGeometry args={[0.1, 0.06, 0.02]} /><Glow c="#f97316" i={1.4} /></mesh>
    <Terminals count={3} y={1.55} z={0.4} width={0.8} />
    <Terminals count={3} y={0.05} z={0.4} width={0.8} />
    <mesh position={[0, -0.05, -0.2]}><boxGeometry args={[1.8, 0.1, 0.35]} /><Mat m={M.metal} /></mesh>
  </group>
);

const Meter = () => (
  <group>
    <RoundedBox args={[1.9, 1.9, 0.3]} radius={0.06} position={[0, 0.95, 0.4]} castShadow><Mat m={M.dark} /></RoundedBox>
    <mesh position={[0, 0.95, -0.15]} castShadow><boxGeometry args={[1.6, 1.6, 0.9]} /><Mat m={M.terminal} /></mesh>
    <mesh position={[0, 1.25, 0.56]}><boxGeometry args={[1.4, 0.6, 0.02]} /><Glow c="#ef4444" i={1.3} /></mesh>
    {Array.from({ length: 8 }).map((_, i) => (
      <mesh key={i} position={[-0.6 + (i % 4) * 0.4, 0.7 - Math.floor(i / 4) * 0.2, 0.56]}><boxGeometry args={[0.12, 0.08, 0.02]} />{i < 5 ? <Glow /> : <Mat m={M.shell} />}</mesh>
    ))}
    {[-0.5, -0.17, 0.17, 0.5].map((x, i) => (
      <mesh key={i} position={[x, 0.3, 0.57]}><boxGeometry args={[0.24, 0.12, 0.04]} /><Mat m={M.shell} /></mesh>
    ))}
  </group>
);

const Cylinder = () => (
  <group position={[0, 0.5, 0]} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow><cylinderGeometry args={[0.42, 0.42, 2.4, 48]} /><Mat m={M.metal} /></mesh>
    {[-1.25, 1.25].map((y, i) => (
      <RoundedBox key={i} args={[1, 0.3, 1]} radius={0.04} position={[0, y, 0]} castShadow><Mat m={M.dark} /></RoundedBox>
    ))}
    <mesh position={[0, 1.95, 0]} castShadow><cylinderGeometry args={[0.1, 0.1, 1.1, 20]} /><Mat m={M.shell} /></mesh>
    {[[0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0, z]}><cylinderGeometry args={[0.035, 0.035, 2.5, 10]} /><Mat m={M.metal} /></mesh>
    ))}
    <mesh position={[0, -1.25, 0.52]}><boxGeometry args={[0.2, 0.12, 0.04]} /><Glow /></mesh>
  </group>
);

const Valve = () => (
  <group>
    <RoundedBox args={[1.8, 0.7, 0.9]} radius={0.06} position={[0, 0.35, 0]} castShadow><Mat m={M.metal} /></RoundedBox>
    {[-1.05, 1.05].map((x, i) => (
      <mesh key={i} position={[x, 0.35, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.24, 0.24, 0.4, 6]} /><Mat m={M.metal} /></mesh>
    ))}
    <mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.9, 40]} /><Mat m={M.dark} /></mesh>
    <RoundedBox args={[0.8, 0.6, 0.5]} radius={0.04} position={[0, 1.15, 0.55]} castShadow><Mat m={M.terminal} /></RoundedBox>
    <mesh position={[0, 1.25, 0.81]}><boxGeometry args={[0.12, 0.08, 0.02]} /><Glow c="#4ade80" /></mesh>
    <mesh position={[0, 1.62, 0]}><cylinderGeometry args={[0.3, 0.3, 0.05, 40]} /><Glow /></mesh>
  </group>
);

const Light = () => (
  <group>
    <mesh position={[0, 0.08, 0]} castShadow><cylinderGeometry args={[0.45, 0.55, 0.16, 40]} /><Mat m={M.dark} /></mesh>
    <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.08, 0.08, 0.5, 16]} /><Mat m={M.metal} /></mesh>
    {["#ef4444", "#f59e0b", "#22c55e", "#5cc8f0"].map((c, i) => (
      <group key={c} position={[0, 0.85 + i * 0.55, 0]}>
        <mesh castShadow><cylinderGeometry args={[0.34, 0.34, 0.5, 40]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={i === 3 ? 1.6 : 0.5} transparent opacity={0.88} /></mesh>
        <mesh position={[0, 0.27, 0]}><cylinderGeometry args={[0.36, 0.36, 0.04, 40]} /><Mat m={M.metal} /></mesh>
      </group>
    ))}
    <mesh position={[0, 3.1, 0]}><cylinderGeometry args={[0.3, 0.36, 0.14, 40]} /><Mat m={M.dark} /></mesh>
  </group>
);

const BoxShape = () => (
  <group>
    <RoundedBox args={[2.4, 1.6, 1.6]} radius={0.08} position={[0, 0.8, 0]} castShadow receiveShadow><Mat m={M.shell} /></RoundedBox>
    <mesh position={[0.5, 1, 0.81]}><boxGeometry args={[1, 0.9, 0.02]} /><Mat m={M.dark} /></mesh>
    <mesh position={[0.5, 1.2, 0.83]}><boxGeometry args={[0.7, 0.3, 0.02]} /><Glow /></mesh>
    {[-0.7, -0.4].map((x, i) => (
      <mesh key={i} position={[x, 1, 0.83]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.06, 24]} />{i ? <Glow c="#22c55e" /> : <Glow c="#ef4444" />}</mesh>
    ))}
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={i} position={[-1.21, 0.4 + i * 0.15, 0]}><boxGeometry args={[0.02, 0.06, 1.2]} /><Mat m={M.dark} /></mesh>
    ))}
  </group>
);

export const SHAPES = { plc: PLC, vfd: VFD, hmi: HMI, servo: Servo, sensor: Sensor, relay: Relay, meter: Meter, cylinder: Cylinder, valve: Valve, light: Light, box: BoxShape };
