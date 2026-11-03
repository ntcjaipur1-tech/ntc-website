import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { IMAGES, INDUSTRIES } from "@/lib/content";
import { PageHero, Reveal } from "@/components/site/Bits";

export default function Industries() {
  return (
    <div data-testid="industries-page">
      <PageHero eyebrow="Industries" title="Automation for every production floor" text="NTC supports eight core industry segments with control, drive, sensing and power-quality products matched to their applications." image={IMAGES.factory} />
      <div className="mx-auto max-w-7xl px-5 sm:px-8 space-y-6">
        {INDUSTRIES.map((ind, i) => (
          <Reveal key={ind.slug}>
            <div id={ind.slug} data-testid={`industry-section-${ind.slug}`} className="scroll-mt-32 grid md:grid-cols-12 gap-0 overflow-hidden rounded-3xl glass card-hover">
              <div className={`md:col-span-5 relative min-h-[240px] ${i % 2 ? "md:order-2" : ""}`}>
                <img src={ind.image} alt={ind.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050a18]/70 to-transparent" />
              </div>
              <div className="md:col-span-7 p-8 md:p-12">
                <div className="flex items-center gap-3"><ind.icon className="h-6 w-6 text-[color:var(--ntc-sky)]" /><span className="font-mono text-xs text-slate-500">0{i + 1}</span></div>
                <h2 className="mt-4 text-2xl md:text-3xl font-semibold text-white">{ind.name}</h2>
                <p className="mt-4 text-[color:var(--ntc-muted)] leading-relaxed">{ind.text}</p>
                <div className="mt-6 flex flex-wrap gap-2">{ind.uses.map((u) => <span key={u} className="rounded-full border border-[color:var(--ntc-sky)]/25 bg-[color:var(--ntc-sky)]/5 px-3 py-1 text-xs text-slate-200">{u}</span>)}</div>
                <Link to={`/quote`} data-testid={`industry-quote-${ind.slug}`} className="mt-8 inline-flex items-center gap-2 text-sm text-[color:var(--ntc-sky)] hover:gap-3 transition-[gap]">Discuss your {ind.name.toLowerCase()} project <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
