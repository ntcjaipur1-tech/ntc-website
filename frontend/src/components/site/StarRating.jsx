import { useState } from "react";
import { Star } from "lucide-react";

export const Stars = ({ value, size = "h-4 w-4", testid }) => (
  <span data-testid={testid} className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${size} ${n <= Math.round(value) ? "fill-[#f5a623] text-[#f5a623]" : "fill-transparent text-slate-500"}`} />)}
  </span>
);

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export const StarInput = ({ value, onChange, testid, big }) => {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className={`flex ${big ? "items-center gap-3" : "flex-col items-start gap-1"}`} onMouseLeave={() => setHover(0)}>
      <div role="radiogroup" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} data-testid={`${testid}-${n}`}
            onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} className="rounded-md p-0.5 transition-transform duration-150 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5821f]">
            <Star className={`${big ? "h-9 w-9" : "h-6 w-6"} transition-colors ${n <= shown ? "fill-[#f5a623] text-[#f5a623]" : "fill-transparent text-slate-500"}`} />
          </button>
        ))}
      </div>
      <span className={`${big ? "min-w-[72px] text-sm" : "h-4 text-xs"} text-slate-300`}>{WORDS[shown]}</span>
    </div>
  );
};
