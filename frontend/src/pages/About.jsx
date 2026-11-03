import { Link } from "react-router-dom";
import { ShieldCheck, Truck, Handshake, Wrench, Smile, Globe2, ArrowRight } from "lucide-react";
import { IMAGES } from "@/lib/content";
import { PageHero, Reveal, SectionHeading } from "@/components/site/Bits";

const PILLARS = [
  { icon: Wrench, title: "Industrial automation expertise", text: "Hands-on understanding of control systems — PLC logic, drive tuning, HMI integration, sensing and power quality — so recommendations fit real machines." },
  { icon: Truck, title: "Sourcing & supply", text: "Reliable sourcing of automation and control products with careful handling, correct documentation and dependable delivery." },
  { icon: Handshake, title: "Customer relationships", text: "We grow with OEMs, panel builders, maintenance teams and plant owners through honest advice and consistent service." },
  { icon: ShieldCheck, title: "Technical support", text: "Pre-sales selection help, compatibility checks and after-sales guidance to keep your lines running." },
  { icon: Smile, title: "Customer satisfaction", text: "Quick responses, transparent quotations and follow-through on every order, big or small." },
  { icon: Globe2, title: "Nationwide expansion vision", text: "From Jaipur's Vishwakarma Industrial Area to customers across India — building a national-level automation brand ready for international growth." },
];

export default function About() {
  return (
    <div data-testid="about-page">
      <PageHero eyebrow="About NTC" title={<>Nityananda Trading Company — <span className="brand-gradient-text">your automation partner</span></>} text="NTC supplies industrial automation and control products to manufacturers across Rajasthan and beyond, backed by technical know-how and a long-term partnership mindset." image={IMAGES.controlRoom} />
      <section className="mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-2 gap-14 items-center">
        <Reveal>
          <img src={IMAGES.panel} alt="Industrial control panel" className="h-[420px] w-full rounded-3xl object-cover border border-white/10" />
        </Reveal>
        <Reveal delay={0.1}>
          <SectionHeading eyebrow="Our story" title="Rooted in Jaipur's industrial heartland" />
          <p className="mt-6 text-[color:var(--ntc-muted)] leading-relaxed">Operating from Sikar Road in the Vishwakarma Industrial Area, NTC works closely with the plants and workshops around us. We understand the pressure of a stopped line and the planning behind a new machine — and we built our business around responding to both.</p>
          <p className="mt-4 text-[color:var(--ntc-muted)] leading-relaxed">Today we supply PLCs, VFDs, HMIs, servo drives, sensors, relays, APFC controllers, timers, pneumatic products, solenoid valves, industrial machinery and industrial lighting.</p>
        </Reveal>
      </section>
      <section className="mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32">
        <SectionHeading eyebrow="What we stand for" title="Six commitments behind every order" />
        <div className="mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={(i % 3) * 0.08}>
              <div data-testid={`about-pillar-${i}`} className="h-full rounded-2xl glass card-hover p-8">
                <p.icon className="h-7 w-7 text-[color:var(--ntc-sky)]" strokeWidth={1.5} />
                <h3 className="mt-6 font-display text-xl font-semibold text-white">{p.title}</h3>
                <p className="mt-3 text-sm text-[color:var(--ntc-muted)] leading-relaxed">{p.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-16 flex flex-wrap gap-4">
          <Link to="/products" className="btn-primary">Explore products <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/contact" className="btn-ghost">Contact NTC</Link>
        </div>
      </section>
    </div>
  );
}
