import {
  Cpu, Gauge, Monitor, Cog, Radar, ToggleRight, Zap, Timer, Wind, GitMerge, Factory, Lightbulb, Box,
  Activity, Thermometer, BatteryCharging,
  Car, Pill, Package, Shirt, UtensilsCrossed, Wrench, PlugZap,
} from "lucide-react";

const U = (id, w = 1600) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;

export const IMAGES = {
  hero: U("photo-1716191299980-a6e8827ba10b", 2200),
  about: U("photo-1540397990819-5197ccf2608a"),
  controlRoom: U("photo-1782945217386-300f33f22069"),
  panel: U("photo-1544724569-5f546fd6f2b5"),
  factory: U("photo-1720036236697-018370867320"),
  circuit: U("photo-1555664424-778a1e5e1b48"),
};

export const ICONS = {
  cpu: Cpu, gauge: Gauge, monitor: Monitor, cog: Cog, radar: Radar, "toggle-right": ToggleRight, zap: Zap,
  timer: Timer, wind: Wind, "git-merge": GitMerge, factory: Factory, lightbulb: Lightbulb, box: Box,
  activity: Activity, thermometer: Thermometer, battery: BatteryCharging,
};
export const iconFor = (name) => ICONS[name] || Box;

export const INDUSTRIES = [
  { slug: "automobile", name: "Automobile", icon: Car, image: U("photo-1567789884554-0b844b597180", 1000),
    text: "Assembly lines, robotic welding cells, paint shops and conveyor systems that demand precise motion and uptime.",
    uses: ["PLCs & HMIs", "Servo drives", "Proximity sensors", "Pneumatics"] },
  { slug: "pharmaceuticals", name: "Pharmaceuticals", icon: Pill, image: U("photo-1757578097654-fdae0f7cf008", 1000),
    text: "Tablet presses, coating, blister packing and clean-room HVAC requiring accurate, validated control.",
    uses: ["HMIs", "VFDs", "Temperature sensors", "Solenoid valves"] },
  { slug: "packaging", name: "Packaging", icon: Package, image: U("photo-1701328778019-e95dedbf5346", 1000),
    text: "Form-fill-seal, labelling, cartoning and end-of-line systems running at high speed.",
    uses: ["Servo drives", "Photoelectric sensors", "Timers", "PLCs"] },
  { slug: "textiles", name: "Textiles", icon: Shirt, image: U("photo-1675176785803-bffbbb0cd2f4", 1000),
    text: "Spinning, weaving, dyeing and finishing machines where speed control saves energy and yarn.",
    uses: ["VFDs", "Relays", "Counters & timers", "APFC panels"] },
  { slug: "food-processing", name: "Food Processing", icon: UtensilsCrossed, image: U("photo-1792955104636-be03d0fb1756", 1000),
    text: "Mixing, cooking, bottling and cold-chain lines that need hygienic, reliable automation.",
    uses: ["Solenoid valves", "Level sensors", "VFDs", "HMIs"] },
  { slug: "engineering", name: "Engineering", icon: Wrench, image: U("photo-1666634157070-6fd830fb5672", 1000),
    text: "CNC, special purpose machines, hydraulics and test benches built by OEMs and fabricators.",
    uses: ["Servo drives", "PLCs", "Pneumatic cylinders", "Sensors"] },
  { slug: "electrical", name: "Electrical", icon: PlugZap, image: U("photo-1544724569-5f546fd6f2b5", 1000),
    text: "Control panels, MCC/PCC panels and power-quality solutions for panel builders and utilities.",
    uses: ["APFC controllers", "Relays", "Timers", "Indicators"] },
  { slug: "general-manufacturing", name: "General Manufacturing", icon: Factory, image: U("photo-1720036236697-018370867320", 1000),
    text: "Plants of every size upgrading from manual operation to smart, efficient automation.",
    uses: ["Industrial machinery", "Industrial lighting", "VFDs", "PLCs"] },
];

export const WHY = [
  { title: "Genuine sourcing", text: "Products sourced through authorised and trusted supply channels, with documentation you can rely on." },
  { title: "Technical guidance", text: "Application-first advice to help you select the right PLC, drive, HMI or sensor for your machine." },
  { title: "Fast response", text: "Quick quotations on WhatsApp, phone and email for urgent breakdowns and new projects." },
  { title: "Wide range", text: "Twelve core automation categories under one roof, from control relays to complete machinery." },
  { title: "Long-term partnership", text: "We build relationships with OEMs, panel builders and plants, not one-off transactions." },
  { title: "Growing reach", text: "Rooted in Jaipur's Vishwakarma Industrial Area and expanding to serve customers across India." },
];

const SHAPE_BY_CATEGORY = {
  plcs: "plc", vfds: "vfd", hmis: "hmi", "servo-drives": "servo", sensors: "sensor", relays: "relay",
  timers: "relay", "apfc-controllers": "meter", "pneumatic-products": "cylinder", "solenoid-valves": "valve",
  "industrial-lighting": "light", "industrial-machinery": "box",
  "energy-power-meters": "meter", "process-controllers": "meter", "power-supplies": "box",
  counters: "meter", "power-quality": "box", "current-transformers": "sensor", accessories: "box",
};
export const shapeFor = (p) => (p?.viewer_shape && p.viewer_shape !== "auto" ? p.viewer_shape : SHAPE_BY_CATEGORY[p?.category] || "box");
export const VIEWER_SHAPES = ["auto", "plc", "vfd", "hmi", "servo", "sensor", "relay", "meter", "cylinder", "valve", "light", "box"];

export const displayName = (p) => {
  if (!(p?.variant_count > 1) || !p.series_name) return p?.name;
  const prefix = p.series_name.replace(/ Series$/, "");
  const base = p.name.replace(p.model, "").replace(/\s+/g, " ").trim() || p.category_name;
  const esc = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (base && prefix.toLowerCase().endsWith(base.toLowerCase())) return prefix;
  return new RegExp(`\\b${esc}\\b`, "i").test(base) ? base : `${prefix} ${base}`;
};
