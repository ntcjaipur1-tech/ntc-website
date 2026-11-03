import { useLocation } from "react-router-dom";
import { useSite } from "@/lib/site";
import { waLink } from "@/lib/api";
import { WhatsAppIcon } from "./Bits";

export const WhatsAppButton = () => {
  const { waText } = useSite();
  const { pathname } = useLocation();
  if (pathname.startsWith("/admin")) return null;
  return (
    <a
      href={waLink(waText)}
      target="_blank"
      rel="noreferrer"
      data-testid="whatsapp-floating-button"
      aria-label="Chat with NTC on WhatsApp"
      className="group fixed bottom-4 right-3 md:bottom-6 md:right-6 z-50 flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_rgba(37,211,102,0.35)] wa-pulse transition-transform duration-300 hover:scale-110 hover:bg-[#1fbe5b]"
    >
      <WhatsAppIcon className="h-6 w-6 md:h-7 md:w-7" />
      <span className="pointer-events-none absolute right-[68px] hidden md:block whitespace-nowrap rounded-full bg-[#0a1430] border border-[#25D366]/40 px-3 py-1.5 text-xs text-white opacity-0 translate-x-2 transition-[opacity,transform] duration-300 group-hover:opacity-100 group-hover:translate-x-0">
        Chat with NTC
      </span>
    </a>
  );
};
