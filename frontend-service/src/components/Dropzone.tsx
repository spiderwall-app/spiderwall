import useTheme from "@/common/hooks/useTheme";
import { UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

interface Props {
  onFiles: (files: File[]) => void;
  accept?: string;
  hint: string;
}

function Dropzone({
  onFiles,
  accept = ".csv",
  hint = "CSV files up to 5MB",
}: Props) {
  const { isDark } = useTheme();
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string>();
  const inputRef = useRef(null);

  const handleFiles = (files: File[]) => {
    if (!files || !files.length) return;
    setFileName(files[0].name);
    onFiles && onFiles(files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() =>
        inputRef.current && (inputRef.current as HTMLButtonElement).click()
      }
      className={`relative flex flex-col items-center justify-center text-center gap-2 rounded-2xl border-2 border-dashed px-6 py-9 cursor-pointer transition-colors ${
        dragging
          ? isDark
            ? "border-violet-400/60 bg-violet-500/10"
            : "border-violet-400 bg-violet-50"
          : isDark
            ? "border-white/15 hover:border-white/25 bg-white/[0.02]"
            : "border-slate-300 hover:border-slate-400 bg-slate-900/[0.015]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e: InputEvent) => handleFiles(e?.target?.files)}
      />
      <div
        className={`p-3 rounded-xl border ${isDark ? "border-white/10 bg-white/[0.04]" : "border-slate-200 bg-white"}`}
      >
        <UploadCloud
          size={20}
          className={isDark ? "text-slate-400" : "text-slate-500"}
        />
      </div>
      {fileName ? (
        <p
          className={`text-sm font-medium ${isDark ? "text-slate-200" : "text-slate-800"}`}
        >
          {fileName}
        </p>
      ) : (
        <>
          <p
            className={`text-sm font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}
          >
            Drop your file here, or{" "}
            <span className="text-violet-400">browse</span>
          </p>
          <p
            className={`text-xs ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            {hint}
          </p>
        </>
      )}
    </div>
  );
}

export default Dropzone;
