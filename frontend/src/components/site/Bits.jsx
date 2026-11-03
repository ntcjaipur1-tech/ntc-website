import { motion } from "framer-motion";

export const Reveal = ({ children, delay = 0, className = "", y = 24 }) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-60px" }}
    transition={{ duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] }}
  >
    {children}
  </motion.div>
);

export const SectionHeading = ({ eyebrow, title, text, className = "" }) => (
  <div className={`max-w-3xl ${className}`}>
    {eyebrow && <div className="eyebrow mb-4 flex items-center gap-3"><span className="h-px w-8 brand-gradient-bar" />{eyebrow}</div>}
    <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white leading-[1.08]">{title}</h2>
    {text && <p className="mt-5 text-base md:text-lg text-[color:var(--ntc-muted)] leading-relaxed">{text}</p>}
  </div>
);

export const PageHero = ({ eyebrow, title, text, image, children }) => (
  <section className="relative overflow-hidden pt-36 pb-20 md:pt-44 md:pb-28 noise">
    {image && <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />}
    <div className="absolute inset-0 bg-gradient-to-b from-[#050a18]/70 via-[#050a18]/85 to-[#050a18]" />
    <div className="absolute inset-0 grid-bg opacity-60" />
    <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
      <Reveal>
        <div className="eyebrow mb-5 flex items-center gap-3"><span className="h-px w-8 brand-gradient-bar" />{eyebrow}</div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white max-w-4xl leading-[1.05]">{title}</h1>
        {text && <p className="mt-6 max-w-2xl text-base md:text-lg text-[color:var(--ntc-muted)] leading-relaxed">{text}</p>}
        {children}
      </Reveal>
    </div>
  </section>
);

export const WhatsAppIcon = ({ className = "h-6 w-6" }) => (
  <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
    <path d="M16.004 3C8.832 3 3 8.83 3 16c0 2.29.6 4.53 1.74 6.5L3 29l6.68-1.75A12.93 12.93 0 0 0 16.004 29C23.17 29 29 23.17 29 16S23.17 3 16.004 3Zm0 23.62c-1.98 0-3.92-.53-5.61-1.53l-.4-.24-3.96 1.04 1.06-3.86-.26-.4A10.6 10.6 0 0 1 5.38 16c0-5.86 4.77-10.62 10.63-10.62S26.62 10.14 26.62 16 21.86 26.62 16 26.62Zm5.83-7.95c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.66 0 1.57 1.14 3.08 1.3 3.3.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.45.21 2 .13.61-.09 1.89-.77 2.15-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z" />
  </svg>
);

export const EmptyState = ({ icon: Icon, title, text, children, testid }) => (
  <div data-testid={testid} className="glass rounded-2xl p-10 md:p-14 text-left md:text-center">
    {Icon && <Icon className="h-10 w-10 text-[color:var(--ntc-sky)] md:mx-auto" strokeWidth={1.4} />}
    <h3 className="mt-5 text-xl font-semibold text-white">{title}</h3>
    {text && <p className="mt-2 text-sm text-[color:var(--ntc-muted)] max-w-xl md:mx-auto">{text}</p>}
    {children && <div className="mt-6 flex flex-wrap gap-3 md:justify-center">{children}</div>}
  </div>
);
