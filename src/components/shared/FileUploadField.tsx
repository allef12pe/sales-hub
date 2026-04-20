import { useRef, useState } from "react";
import { Upload, ExternalLink, X, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useFileUpload } from "@/hooks/useFileUpload";

export interface FileUploadRenderConfig {
  bucket?: string;
  accept?: string;
  max_mb?: number;
  path_template?: string;
  store?: "public_url" | "path";
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  renderConfig: FileUploadRenderConfig;
  context?: Record<string, string | number | null | undefined>;
  label?: React.ReactNode;
  borderCls?: string;
  disabled?: boolean;
  buttonLabel?: string;
  /**
   * "deferred" (default): keep file in memory and notify via onFileSelected.
   * Upload only happens when the parent triggers it (typically on Save).
   * "immediate": legacy behavior — upload to Storage on selection.
   */
  mode?: "immediate" | "deferred";
  /** Called when the user picks or clears a pending file (deferred mode). */
  onFileSelected?: (file: File | null) => void;
  /** External pending file (controlled by parent), used for display only. */
  pendingFile?: File | null;
}

export function FileUploadField({
  value,
  onChange,
  renderConfig,
  context,
  label,
  borderCls,
  disabled,
  buttonLabel = "Anexar arquivo",
  mode = "deferred",
  onFileSelected,
  pendingFile,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, isUploading } = useFileUpload();
  const [internalPending, setInternalPending] = useState<File | null>(null);
  const bucket = renderConfig.bucket ?? "comprovantes";
  const maxMb = renderConfig.max_mb ?? 10;

  const effectivePending = pendingFile !== undefined ? pendingFile : internalPending;

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > maxMb * 1024 * 1024) {
      alert(`Arquivo excede ${maxMb}MB`);
      return;
    }

    if (mode === "deferred") {
      if (pendingFile === undefined) setInternalPending(file);
      onFileSelected?.(file);
      return;
    }

    const url = await upload(file, {
      bucket,
      pathTemplate: renderConfig.path_template,
      context,
      store: renderConfig.store ?? "public_url",
    });
    if (url) onChange(url);
  };

  const clearPending = () => {
    if (pendingFile === undefined) setInternalPending(null);
    onFileSelected?.(null);
  };

  const clearSaved = () => onChange("");

  return (
    <div className="space-y-1.5">
      {label}
      <div
        className={cn(
          "flex items-center gap-2 rounded-md border px-2 py-1.5 h-9 bg-background",
          borderCls,
        )}
      >
        {effectivePending ? (
          <>
            <div
              className="flex items-center gap-1 text-xs text-foreground truncate flex-1 min-w-0"
              title={effectivePending.name}
            >
              <FileText className="w-3 h-3 shrink-0" />
              <span className="truncate">{effectivePending.name}</span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={clearPending}
              disabled={disabled || isUploading}
              aria-label="Remover anexo pendente"
            >
              <X className="w-3 h-3" />
            </Button>
          </>
        ) : value ? (
          <>
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs text-primary hover:underline truncate flex-1 min-w-0"
              title={value}
            >
              <ExternalLink className="w-3 h-3 shrink-0" />
              <span className="truncate">Ver arquivo</span>
            </a>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={clearSaved}
              disabled={disabled || isUploading}
              aria-label="Remover"
            >
              <X className="w-3 h-3" />
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs flex-1 justify-start"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || isUploading}
          >
            {isUploading ? (
              <Loader2 className="w-3 h-3 mr-1 animate-spin" />
            ) : (
              <Upload className="w-3 h-3 mr-1" />
            )}
            {isUploading ? "Enviando..." : buttonLabel}
          </Button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={renderConfig.accept ?? "image/*,application/pdf"}
          className="hidden"
          onChange={handleSelect}
        />
      </div>
    </div>
  );
}
