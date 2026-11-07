import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, ShieldCheck, Wrench, Zap, Layers, Handshake, Globe2, Mail, Phone, MapPin } from "lucide-react";
import { api, CONTACT, waLink } from "@/lib/api";
import { IMAGES, INDUSTRIES, WHY, iconFor } from "@/lib/content";
import { Reveal, SectionHeading, WhatsAppIcon } from "@/components/site/Bits";
import { HeroShowcase } from "@/components/site/HeroShowcase";
import { BusinessProducts } from "@/components/site/BusinessProducts";
import { LightingHighlight } from "@/components/site/LightingHighlight";
import { Testimonials } from "@/components/site/Testimonials";
import { QuoteForm } from "@/components/site/QuoteForm";

const Categories = ({ cats }) => (
  <section data-testid="home-categories" className="mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32">
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
      <SectionHeading eyebrow="Featured categories" title={<>Every layer of your <span className="brand-gradient-text">control system</span></>} text="From the field sensor to the operator panel, choose from our core automation categories." />
      <Link to="/products" data-testid="categories-view-all" className="inline-flex items-center gap-2 text-sm text-[color:var(--ntc-sky)] hover:gap-3 transition-[gap]">View full catalogue <ArrowRight className="h-4 w-4" /></Link>
    </div>
    <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
      {cats.filter((c) => c.product_count > 0).map((c, i) => { const I = iconFor(c.icon); return (
        <Reveal key={c.slug} delay={(i % 4) * 0.06} className={i === 0 || i === 5 ? "md:col-span-2" : ""}>
          <Link to={`/products?category=${c.slug}`} data-testid={`category-card-${c.slug}`} className="group relative flex h-full min-h-[180px] flex-col justify-between overflow-hidden rounded-2xl glass card-hover p-6">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[color:var(--ntc-royal)]/20 blur-3xl transition-opacity group-hover:opacity-100 opacity-50" />
            <div className="flex items-start justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#0f4fb0]/30 to-[#a866ac]/20 border border-white/10"><I className="h-6 w-6 text-[color:var(--ntc-sky)]" strokeWidth={1.5} /></span>
              <ArrowUpRight className="h-5 w-5 text-slate-500 transition-[color,transform] group-hover:text-white group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </div>
            <div className="mt-8">
              <div className="font-mono text-[10px] text-slate-500">{String(i + 1).padStart(2, "0")} · {c.product_count} products</div>
              <h3 className="mt-1 font-display text-lg font-semibold text-white">{c.name}</h3>
              {(i === 0 || i === 5) && <p className="mt-2 text-sm text-[color:var(--ntc-muted)] max-w-sm">{c.description}</p>}
            </div>
          </Link>
        </Reveal>
      ); })}
    </div>
  </section>
);

const About = () => (
  <section data-testid="home-about" className="mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 grid lg:grid-cols-12 gap-14 items-center">
    <Reveal className="lg:col-span-6 relative">
      <div className="relative overflow-hidden rounded-3xl border border-white/10">
        <img src={IMAGES.about} alt="Engineer working on automation" className="h-[460px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061334] via-transparent" />
      </div>
      <div className="glass absolute -bottom-8 right-4 md:-right-6 rounded-2xl p-5 w-64">
        <div className="eyebrow">Based in</div>
        <div className="mt-2 font-display text-xl text-white">Vishwakarma Industrial Area, Jaipur</div>
      </div>
    </Reveal>
    <Reveal className="lg:col-span-6" delay={0.1}>
      <SectionHeading eyebrow="About NTC" title={<>Automation expertise with a <span className="brand-gradient-text">partner's commitment</span></>} />
      <p className="mt-6 text-[color:var(--ntc-muted)] leading-relaxed">NTC – Nityananda Trading Company helps manufacturers, OEMs and panel builders source the right industrial automation and control products. We combine dependable sourcing with practical technical support, so your machines run longer and your projects stay on schedule.</p>
      <div className="mt-8 grid sm:grid-cols-2 gap-4">
        {[[ShieldCheck, "Sourcing & supply"], [Wrench, "Technical support"], [Handshake, "Customer relationships"], [Globe2, "Nationwide vision"]].map(([I, t]) => (
          <div key={t} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3.5"><I className="h-5 w-5 text-[color:var(--ntc-sky)]" /><span className="text-sm text-slate-200">{t}</span></div>
        ))}
      </div>
      <Link to="/about" data-testid="home-about-link" className="mt-10 inline-flex items-center gap-2 text-sm text-[color:var(--ntc-sky)] hover:gap-3 transition-[gap]">More about NTC <ArrowRight className="h-4 w-4" /></Link>
    </Reveal>
  </section>
);

const Industries = () => (
  <section data-testid="home-industries" className="py-24 md:py-32">
    <div className="mx-auto max-w-7xl px-5 sm:px-8">
      <SectionHeading eyebrow="Industries served" title="Built for the plants that build India" />
    </div>
    <div className="mt-14 mx-auto max-w-7xl px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
      {INDUSTRIES.map((ind, i) => (
        <Reveal key={ind.slug} delay={(i % 4) * 0.07}>
          <Link to={`/industries#${ind.slug}`} data-testid={`industry-tile-${ind.slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-white/10">
            <img src={ind.image} alt={ind.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#061334] via-[#061334]/50 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <ind.icon className="h-5 w-5 text-[color:var(--ntc-sky)]" />
              <h3 className="mt-2 font-display text-lg font-semibold text-white">{ind.name}</h3>
              <p className="mt-1 text-xs text-slate-300 line-clamp-2 opacity-0 translate-y-2 transition-[opacity,transform] duration-300 group-hover:opacity-100 group-hover:translate-y-0">{ind.text}</p>
            </div>
          </Link>
        </Reveal>
      ))}
    </div>
  </section>
);

const Why = () => (
  <section data-testid="home-why" className="relative py-24 md:py-32 overflow-hidden">
    <div className="absolute inset-0 grid-bg opacity-40" />
    <div className="relative mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-12 gap-12">
      <div className="lg:col-span-4">
        <SectionHeading eyebrow="Why choose NTC" title="Reliability you can wire into your plant" />
        <div className="mt-10 flex gap-3"><Zap className="h-5 w-5 text-[color:var(--ntc-mauve)]" /><Layers className="h-5 w-5 text-[color:var(--ntc-royal)]" /><ShieldCheck className="h-5 w-5 text-[color:var(--ntc-sky)]" /></div>
      </div>
      <div className="lg:col-span-8 grid sm:grid-cols-2 gap-px rounded-2xl overflow-hidden border border-white/10 bg-white/10">
        {WHY.map((w, i) => (
          <div key={w.title} data-testid={`why-item-${i}`} className="group bg-[#061334] p-8 transition-colors hover:bg-[#0e2050]">
            <div className="font-mono text-xs text-[color:var(--ntc-sky)]">0{i + 1}</div>
            <h3 className="mt-4 font-display text-xl font-semibold text-white">{w.title}</h3>
            <p className="mt-3 text-sm text-[color:var(--ntc-muted)] leading-relaxed">{w.text}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const Inquiry = () => (
  <section data-testid="home-inquiry" className="mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32">
    <div className="relative overflow-hidden rounded-3xl glass p-6 sm:p-10 lg:p-14 grid lg:grid-cols-12 gap-12">
      <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[color:var(--ntc-mauve)]/20 blur-3xl" />
      <div className="absolute -right-20 -bottom-20 h-72 w-72 rounded-full bg-[color:var(--ntc-royal)]/25 blur-3xl" />
      <div className="relative lg:col-span-5">
        <SectionHeading eyebrow="B2B inquiry" title="Tell us what your line needs" text="Share your requirement and receive a quotation from the NTC team. Prefer chatting? We're on WhatsApp." />
        <div className="mt-10 space-y-4 text-sm">
          <a href={waLink()} target="_blank" rel="noreferrer" data-testid="home-inquiry-whatsapp" className="flex items-center gap-3 text-slate-200 hover:text-white"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366]"><WhatsAppIcon className="h-5 w-5 text-white" /></span>WhatsApp {CONTACT.phone}</a>
          <a href={`tel:+${CONTACT.phoneRaw}`} className="flex items-center gap-3 text-slate-200 hover:text-white"><span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10"><Phone className="h-4 w-4 text-[color:var(--ntc-sky)]" /></span>{CONTACT.phone}</a>
          <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-3 text-slate-200 hover:text-white"><span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10"><Mail className="h-4 w-4 text-[color:var(--ntc-sky)]" /></span>{CONTACT.email}</a>
          <div className="flex items-start gap-3 text-slate-400"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10"><MapPin className="h-4 w-4 text-[color:var(--ntc-sky)]" /></span>{CONTACT.address}</div>
        </div>
      </div>
      <div className="relative lg:col-span-7"><QuoteForm testPrefix="home-quote" /></div>
    </div>
  </section>
);

export default function Home() {
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => api.get("/categories").then((r) => r.data) });
  return (
    <div data-testid="home-page">
      <HeroShowcase cats={cats} />
      <Categories cats={cats} />
      <BusinessProducts cats={cats} />
      <LightingHighlight />
      <About />
      <Industries />
      <Why />
      <Testimonials />
      <Inquiry />
    </div>
  );
}
