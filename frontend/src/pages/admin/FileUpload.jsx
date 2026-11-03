import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";

export const FileUpload = ({ kind, accept, label, onUploaded, multiple = false, testid }) => {
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const onChange = async (e) => {
    const files = [...e.target.files];
    if (!files.length) return;
    setBusy(true);
    for (const f of files) {
      const fd = new FormData();
      fd.append("file", f);
      fd.append("kind", kind);
      try {
        const { data } = await api.post("/admin/upload", fd);
        onUploaded(data);
      } catch (err) { toast.error(`${f.name}: ${formatApiError(err)}`); }
    }
    setBusy(false);
    e.target.value = "";
  };
  return (
    <>
      <input ref={ref} type="file" accept={accept} multiple={multiple} className="hidden" onChange={onChange} data-testid={`${testid}-input`} />
      <button type="button" data-testid={testid} onClick={() => ref.current.click()} disabled={busy} className="inline-flex items-center gap-2 rounded-lg border border-dashed border-[color:var(--ntc-sky)]/40 px-4 py-2.5 text-sm text-[color:var(--ntc-sky)] hover:bg-[color:var(--ntc-sky)]/5 disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{label}
      </button>
    </>
  );
};
