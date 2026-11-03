import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ArrowUpRight, ShieldCheck, Wrench, Zap, Layers, Handshake, Globe2, PackageSearch, Mail, Phone, MapPin } from "lucide-react";
import { api, CONTACT, waLink } from "@/lib/api";
import { IMAGES, INDUSTRIES, WHY, iconFor } from "@/lib/content";
import { Reveal, SectionHeading, EmptyState, WhatsAppIcon } from "@/components/site/Bits";
import { ProductCard } from "@/components/site/ProductCard";
import { QuoteForm } from "@/components/site/QuoteForm";

const HEADLINE = ["Powering", "Industries", "Through", "Intelligent", "Automation"];

const Hero = ({ cats }) => (
  <section data-testid="home-hero" className="relative min-h-[100svh] overflow-hidden noise flex items-center">
    <motion.img initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: "easeOut" }} src={IMAGES.hero} alt="Industrial automation robotics" className="absolute inset-0 h-full w-full object-cover" />
    <div className="absolute inset-0 bg-gradient-to-r from-[#050a18] via-[#050a18]/88 to-[#050a18]/35" />
    <div className="absolute inset-0 bg-gradient-to-t from-[#050a18] via-transparent to-[#050a18]/60" />
    <div className="absolute inset-0 grid-bg opacity-50" />
    <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[color:var(--ntc-sky)]/10 to-transparent scan-line" />
    <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8 pt-36 pb-24 grid lg:grid-cols-12 gap-12 items-end">
      <div className="lg:col-span-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="eyebrow mb-6 flex items-center gap-3">
          <span className="h-px w-10 brand-gradient-bar" />NTC · Nityananda Trading Company · Jaipur
        </motion.div>
        <h1 data-testid="hero-headline" aria-label={HEADLINE.join(" ")} className="text-4xl sm:text-5xl lg:text-7xl font-semibold tracking-tight leading-[1.02] text-white">
          {HEADLINE.map((w, i) => (
            <motion.span key={w} aria-hidden="true" initial={{ opacity: 0, y: 40, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: 0.35 + i * 0.14, duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
              className={`inline-block mr-[0.25em] ${i >= 3 ? "brand-gradient-text" : ""}`}>{w}{" "}</motion.span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 0.8 }} className="mt-8 max-w-2xl text-base md:text-lg text-slate-300 leading-relaxed">
          PLCs, VFDs, HMIs, servo drives, sensors, APFC controllers, pneumatics and industrial lighting — sourced right, supported by engineers, delivered to plants across India.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }} className="mt-10 flex flex-wrap gap-4">
          <Link to="/products" data-testid="hero-explore-catalogue-button" className="btn-primary">Explore Catalogue <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/quote" data-testid="hero-get-quote-button" className="btn-ghost">Get Instant Quote</Link>
        </motion.div>
      </div>
      <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.1, duration: 0.9 }} className="lg:col-span-4 hidden lg:block">
        <div className="glass rounded-2xl p-6 float-slow">
          <div className="flex items-center justify-between"><span className="eyebrow">Product range</span><span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />Live</span></div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            {cats.slice(0, 8).map((c) => { const I = iconFor(c.icon); return (
              <Link key={c.slug} to={`/products?category=${c.slug}`} className="flex items-center gap-2 rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2.5 text-xs text-slate-200 hover:border-[color:var(--ntc-sky)]/50 transition-colors"><I className="h-4 w-4 text-[color:var(--ntc-sky)]" />{c.name}</Link>
            ); })}
          </div>
        </div>
      </motion.div>
    </div>
    <div className="absolute bottom-0 inset-x-0 border-t border-white/5 bg-[#050a18]/60 backdrop-blur-md overflow-hidden">
      <div className="flex w-max marquee gap-12 py-3.5 font-mono text-xs uppercase tracking-[0.25em] text-slate-400">
        {[...Array(2)].flatMap((_, k) => cats.map((c) => <span key={`${k}-${c.slug}`} className="flex items-center gap-12">{c.name}<span className="text-[color:var(--ntc-mauve)]">◆</span></span>))}
      </div>
    </div>
  </section>
);

const Categories = ({ cats }) => (
  <section data-testid="home-categories" className="mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32">
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
      <SectionHeading eyebrow="Featured categories" title={<>Every layer of your <span className="brand-gradient-text">control system</span></>} text="From the field sensor to the operator panel, choose from twelve core automation categories." />
      <Link to="/products" data-testid="categories-view-all" className="inline-flex items-center gap-2 text-sm text-[color:var(--ntc-sky)] hover:gap-3 transition-[gap]">View full catalogue <ArrowRight className="h-4 w-4" /></Link>
    </div>
    <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5">
      {cats.map((c, i) => { const I = iconFor(c.icon); return (
        <Reveal key={c.slug} delay={(i % 4) * 0.06} className={i === 0 || i === 5 ? "md:col-span-2" : ""}>
          <Link to={`/products?category=${c.slug}`} data-testid={`category-card-${c.slug}`} className="group relative flex h-full min-h-[180px] flex-col justify-between overflow-hidden rounded-2xl glass card-hover p-6">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[color:var(--ntc-royal)]/20 blur-3xl transition-opacity group-hover:opacity-100 opacity-50" />
            <div className="flex items-start justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#1e5bd8]/30 to-[#b06fb5]/20 border border-white/10"><I className="h-6 w-6 text-[color:var(--ntc-sky)]" strokeWidth={1.5} /></span>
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

const Products = () => {
  const { data } = useQuery({ queryKey: ["home-products"], queryFn: () => api.get("/products", { params: { limit: 8 } }).then((r) => r.data) });
  const items = data?.items || [];
  const featured = [...items.filter((p) => p.featured), ...items.filter((p) => !p.featured)].slice(0, 4);
  return (
    <section data-testid="home-products" className="relative py-24 md:py-32 bg-gradient-to-b from-transparent via-[#081230]/60 to-transparent">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading eyebrow="Products" title="Featured automation products" text="Open any product to explore it in an interactive 3D viewer with full specifications and datasheets." />
        <div className="mt-14">
          {featured.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{featured.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
          ) : (
            <EmptyState testid="home-products-empty" icon={PackageSearch} title="Our online catalogue is being updated" text="Products are being added by the NTC team. Tell us what you need and we will share availability and a quotation right away.">
              <Link to="/quote" className="btn-primary">Request a quote</Link>
              <a href={waLink()} target="_blank" rel="noreferrer" className="btn-ghost"><WhatsAppIcon className="h-4 w-4" />Ask on WhatsApp</a>
            </EmptyState>
          )}
        </div>
      </div>
    </section>
  );
};

const About = () => (
  <section data-testid="home-about" className="mx-auto max-w-7xl px-5 sm:px-8 py-24 md:py-32 grid lg:grid-cols-12 gap-14 items-center">
    <Reveal className="lg:col-span-6 relative">
      <div className="relative overflow-hidden rounded-3xl border border-white/10">
        <img src={IMAGES.about} alt="Engineer working on automation" className="h-[460px] w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050a18] via-transparent" />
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
            <div className="absolute inset-0 bg-gradient-to-t from-[#050a18] via-[#050a18]/50 to-transparent" />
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
          <div key={w.title} data-testid={`why-item-${i}`} className="group bg-[#050a18] p-8 transition-colors hover:bg-[#0a1638]">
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
      <Hero cats={cats} />
      <Categories cats={cats} />
      <Products />
      <About />
      <Industries />
      <Why />
      <Inquiry />
    </div>
  );
}
