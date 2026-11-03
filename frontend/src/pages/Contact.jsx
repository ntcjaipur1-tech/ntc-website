import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { CONTACT } from "@/lib/api";
import { PageHero } from "@/components/site/Bits";
import { QuoteForm } from "@/components/site/QuoteForm";
import { WhatsAppCard } from "./Quote";

const INFO = [
  { icon: MapPin, label: "Visit", value: CONTACT.address },
  { icon: Phone, label: "Call", value: CONTACT.phone, href: `tel:+${CONTACT.phoneRaw}` },
  { icon: Mail, label: "Email", value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { icon: Clock, label: "Hours", value: "Mon – Sat, 10:00 – 19:00 IST" },
];

export default function Contact() {
  return (
    <div data-testid="contact-page">
      <PageHero eyebrow="Contact" title="Let's power your next project" text="Reach the NTC team by WhatsApp, phone, email or visit us in Jaipur." />
      <div className="mx-auto max-w-7xl px-5 sm:px-8 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <WhatsAppCard testid="contact-whatsapp-card" />
          {INFO.map((i) => {
            const Inner = (
              <div className="flex gap-4 rounded-2xl glass p-5">
                <i.icon className="h-5 w-5 mt-0.5 shrink-0 text-[color:var(--ntc-sky)]" />
                <div><div className="eyebrow !text-[10px]">{i.label}</div><div className="mt-1 text-sm text-slate-200 break-words">{i.value}</div></div>
              </div>
            );
            return i.href ? <a key={i.label} href={i.href} data-testid={`contact-${i.label.toLowerCase()}-link`} className="block card-hover rounded-2xl">{Inner}</a> : <div key={i.label}>{Inner}</div>;
          })}
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <iframe title="NTC location" data-testid="contact-map" className="h-64 w-full grayscale invert-[0.9] hue-rotate-180" loading="lazy" src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.mapQuery)}&output=embed`} />
          </div>
        </div>
        <div className="lg:col-span-7 glass rounded-3xl p-6 sm:p-10 h-fit">
          <h2 className="text-2xl font-semibold text-white">Send an inquiry</h2>
          <p className="mt-2 mb-8 text-sm text-[color:var(--ntc-muted)]">Your inquiry is saved and our team is notified by email immediately.</p>
          <QuoteForm source="contact_page" testPrefix="contact-quote" />
        </div>
      </div>
    </div>
  );
}
