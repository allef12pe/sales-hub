import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface FileUploadOptions {
  bucket: string;
  pathTemplate?: string; // e.g. "won-{entity_id}/{record_id}-{ts}-{filename}"
  context?: Record<string, string | number | null | undefined>;
  store?: "public_url" | "path";
}

function renderTemplate(tpl: string, ctx: Record<string, unknown>): string {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => {
    const v = ctx[k];
    return v === undefined || v === null ? "" : String(v);
  });
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export function useFileUpload() {
  const [isUploading, setIsUploading] = useState(false);

  async function upload(file: File, opts: FileUploadOptions): Promise<string | null> {
    setIsUploading(true);
    try {
      const ts = Date.now();
      const ctx = {
        ts,
        filename: sanitizeFilename(file.name),
        ...(opts.context ?? {}),
      };
      const tpl = opts.pathTemplate ?? "{ts}-{filename}";
      const path = renderTemplate(tpl, ctx);

      const { error } = await supabase.storage
        .from(opts.bucket)
        .upload(path, file, { upsert: true, contentType: file.type });

      if (error) {
        toast.error(`Falha ao enviar arquivo: ${error.message}`);
        return null;
      }

      if ((opts.store ?? "public_url") === "public_url") {
        const { data } = supabase.storage.from(opts.bucket).getPublicUrl(path);
        return data.publicUrl;
      }
      return path;
    } finally {
      setIsUploading(false);
    }
  }

  return { upload, isUploading };
}
