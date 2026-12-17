"use client";

import { useRef, useState } from "react";
import { Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { sources, ApiError } from "@/lib/api";

interface UploadZoneProps {
  projectId: string;
  onUploaded: () => void;
}

const ALLOWED = [".pdf", ".docx", ".md", ".markdown", ".txt"];

async function computeFileSha256(file: File): Promise<string | undefined> {
  if (typeof crypto === "undefined" || !crypto.subtle) return undefined;
  const buf = await file.arrayBuffer();
  const hashBuf = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function UploadZone({ projectId, onUploaded }: UploadZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setSuccessMsg(null);

    const fileList = Array.from(files);
    for (const file of fileList) {
      const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
      if (!ALLOWED.includes(ext)) {
        setError(
          `Unsupported file type: ${ext}. Allowed: ${ALLOWED.join(", ")}`
        );
        return;
      }
      if (file.size === 0) {
        setError(`File is empty: ${file.name}.`);
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        setError(`File too large: ${file.name}. Maximum size is 25 MB.`);
        return;
      }
    }

    setUploading(true);
    setProgress(0);

    try {
      for (const file of fileList) {
        setActiveFile(file.name);
        setProgress(5);
        const fileHash = await computeFileSha256(file);

        // 1. Get signed upload URL + create Source row
        const { upload_url, source_id } = await sources.getUploadUrl({
          project_id: projectId,
          file_name: file.name,
          file_type: file.type || "application/octet-stream",
          file_hash: fileHash,
        });

        // 2. Upload file bytes directly with XHR progress tracking
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", upload_url);
          xhr.setRequestHeader(
            "Content-Type",
            file.type || "application/octet-stream"
          );
          xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
              setProgress(Math.max(10, Math.round((e.loaded / e.total) * 100)));
            }
          });
          xhr.onload = () => {
            if (xhr.status < 300) {
              resolve();
            } else {
              let detail = `Upload failed (${xhr.status})`;
              try {
                const parsed = JSON.parse(xhr.responseText);
                if (parsed?.detail) detail = parsed.detail;
              } catch {
                // non-JSON response
              }
              reject(new Error(detail));
            }
          };
          xhr.onerror = () =>
            reject(new Error("Network error during file upload."));
          xhr.send(file);
        });

        // 3. Confirm upload and start background ingestion
        await sources.completeUpload({ source_id });
      }
      setSuccessMsg(
        fileList.length === 1
          ? `Uploaded "${fileList[0].name}" — ingestion started.`
          : `Uploaded ${fileList.length} files — ingestion started.`
      );
      onUploaded();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.detail : (err as Error).message
      );
    } finally {
      setUploading(false);
      setActiveFile(null);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop files here or click to upload"
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={(e) =>
          e.key === "Enter" && !uploading && inputRef.current?.click()
        }
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!uploading) handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all",
          dragging
            ? "border-[#36D8C4] bg-[#B8EDFF]/30 scale-[1.01]"
            : "border-[#153D8A]/20 hover:border-[#64C8EF] hover:bg-[#EDF7FC]/60",
          uploading && "opacity-75 cursor-wait"
        )}
      >
        <Upload
          className="w-10 h-10 mx-auto mb-3 text-[#153D8A]"
          aria-hidden="true"
        />
        <p className="font-display font-semibold text-[#07194D]">
          {uploading
            ? `Uploading ${activeFile ?? "file"}… (${progress}%)`
            : "Drop PDFs or documents here, or click to browse"}
        </p>
        <p className="text-sm text-[#4A6A9B] mt-1">
          Supported: PDF, DOCX, Markdown, TXT — max 25 MB (duplicate files
          automatically detected)
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.docx,.md,.markdown,.txt"
        className="sr-only"
        aria-hidden="true"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {uploading && <Progress value={progress} className="mt-3" />}

      {successMsg && (
        <p className="mt-3 text-sm text-[#07194D] flex items-center gap-1.5">
          <CheckCircle2
            className="w-4 h-4 text-[#36D8C4] shrink-0"
            aria-hidden="true"
          />
          {successMsg}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm text-berry flex items-center gap-1.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}
