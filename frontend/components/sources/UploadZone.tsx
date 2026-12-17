"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { sources, ApiError } from "@/lib/api";

interface UploadZoneProps {
  projectId: string;
  onUploaded: () => void;
}

const ALLOWED = [".pdf", ".docx", ".md", ".markdown", ".txt"];

export function UploadZone({ projectId, onUploaded }: UploadZoneProps) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);

    for (const file of Array.from(files)) {
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      if (!ALLOWED.includes(ext)) {
        setError(
          `Unsupported file type: ${ext}. Allowed: ${ALLOWED.join(", ")}`
        );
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
      for (const file of Array.from(files)) {
        // 1. Get presigned URL
        const { upload_url, source_id } = await sources.getUploadUrl({
          project_id: projectId,
          file_name: file.name,
          file_type: file.type || "application/octet-stream",
        });

        // 2. Upload directly to S3 with XHR progress tracking
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", upload_url);
          xhr.setRequestHeader(
            "Content-Type",
            file.type || "application/octet-stream"
          );
          xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
              setProgress(Math.round((e.loaded / e.total) * 100));
            }
          });
          xhr.onload = () =>
            xhr.status < 300
              ? resolve()
              : reject(new Error(`S3 upload failed: ${xhr.status}`));
          xhr.onerror = () =>
            reject(new Error("Network error during upload"));
          xhr.send(file);
        });

        // 3. Confirm upload and start ingestion
        await sources.completeUpload({ source_id });
      }
      onUploaded();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.detail : (err as Error).message
      );
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop files here or click to upload"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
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
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-all",
          dragging
            ? "border-sky bg-ice/50 scale-[1.01]"
            : "border-border-arctic hover:border-sky hover:bg-ice/20"
        )}
      >
        <Upload
          className="w-10 h-10 mx-auto mb-3 text-text-muted"
          aria-hidden="true"
        />
        <p className="font-heading font-semibold text-arctic">
          {uploading ? "Uploading…" : "Drop files here or click to browse"}
        </p>
        <p className="text-sm text-text-secondary mt-1">
          Supported: PDF, DOCX, Markdown, TXT — max 25 MB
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

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm text-berry flex items-center gap-1"
        >
          <span aria-hidden="true">⚠</span> {error}
        </p>
      )}
    </div>
  );
}
