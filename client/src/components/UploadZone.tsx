import { useCallback, useState, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, ShieldAlert, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUploadScan } from "@/hooks/use-scans";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

const ANALYSIS_STEPS = [
  { id: 1, label: "Uploading file...", duration: 600 },
  { id: 2, label: "Extracting pixel data...", duration: 700 },
  { id: 3, label: "Calculating file entropy...", duration: 900 },
  { id: 4, label: "Analysing bit-plane variance...", duration: 800 },
  { id: 5, label: "Running LSB forensic scan...", duration: 1000 },
  { id: 6, label: "Generating threat verdict...", duration: 600 },
];

function ScanProgress({ filename }: { filename: string }) {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    let elapsed = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    ANALYSIS_STEPS.forEach((step, i) => {
      const t = setTimeout(() => setCurrentStep(i + 1), elapsed);
      timers.push(t);
      elapsed += step.duration;
    });
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm z-10 p-6"
    >
      {/* Pulsing shield */}
      <div className="relative mb-4">
        <div className="absolute inset-0 bg-primary/30 blur-2xl rounded-full animate-pulse scale-150" />
        <div className="relative w-14 h-14 rounded-full bg-primary/10 border-2 border-primary/40 flex items-center justify-center">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
        </div>
      </div>

      <h3 className="text-sm font-display font-bold text-primary uppercase tracking-widest mb-1">
        Analyzing Artifact
      </h3>
      <p className="text-xs text-muted-foreground font-mono truncate max-w-[200px] mb-4">{filename}</p>

      {/* Steps */}
      <div className="w-full max-w-xs space-y-2">
        {ANALYSIS_STEPS.map((step, i) => {
          const done = currentStep > i;
          const active = currentStep === i;
          return (
            <div key={step.id} className="flex items-center gap-2">
              {done ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
              ) : active ? (
                <Loader2 className="w-3.5 h-3.5 text-primary/70 animate-spin shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-muted-foreground/30 shrink-0" />
              )}
              <span className={cn(
                "text-xs font-mono transition-colors",
                done ? "text-primary/70 line-through" : active ? "text-foreground" : "text-muted-foreground/40"
              )}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Scan line sweep */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
        <motion.div
          className="w-full h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent"
          animate={{ y: [0, 256, 0] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
        />
      </div>
    </motion.div>
  );
}

export function UploadZone() {
  const [_, setLocation] = useLocation();
  const { mutateAsync: uploadFile, isPending } = useUploadScan();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<string>("");

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    setUploadError(null);
    setCurrentFile(acceptedFiles[0].name);
    try {
      const file = acceptedFiles[0];
      const result = await uploadFile(file);
      setTimeout(() => {
        setLocation(`/scans/${result.id}`);
      }, 500);
    } catch (err) {
      console.error(err);
      setUploadError("Analysis failed. Please try another file.");
    }
  }, [uploadFile, setLocation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.webp', '.bmp'],
      'video/*': ['.mp4', '.mov', '.avi'],
      'audio/*': ['.mp3', '.wav', '.ogg'],
      'application/pdf': ['.pdf']
    },
    maxFiles: 1,
    disabled: isPending
  });

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        data-testid="dropzone-upload"
        className={cn(
          "relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer h-56 flex flex-col items-center justify-center text-center p-8 bg-card/30",
          isDragActive
            ? "border-primary bg-primary/5 shadow-[0_0_40px_rgba(16,185,129,0.15)] scale-[1.01]"
            : isPending
            ? "border-primary/50 bg-card/50 cursor-wait"
            : "border-border hover:border-primary/40 hover:bg-card/50"
        )}
      >
        <input {...getInputProps()} />

        {/* Corner brackets */}
        <div className="absolute top-2 left-2 w-5 h-5 border-t-2 border-l-2 border-primary/40 rounded-tl-sm" />
        <div className="absolute top-2 right-2 w-5 h-5 border-t-2 border-r-2 border-primary/40 rounded-tr-sm" />
        <div className="absolute bottom-2 left-2 w-5 h-5 border-b-2 border-l-2 border-primary/40 rounded-bl-sm" />
        <div className="absolute bottom-2 right-2 w-5 h-5 border-b-2 border-r-2 border-primary/40 rounded-br-sm" />

        <AnimatePresence mode="wait">
          {isPending ? (
            <ScanProgress key="progress" filename={currentFile} />
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center gap-4"
            >
              <motion.div
                animate={isDragActive ? { scale: 1.15, rotate: 5 } : { scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={cn(
                  "p-4 rounded-full border transition-colors",
                  isDragActive
                    ? "bg-primary/20 border-primary text-primary"
                    : "bg-secondary/50 border-border text-muted-foreground"
                )}
              >
                <Upload className="w-8 h-8" />
              </motion.div>

              <div className="space-y-1">
                <h3 className="text-xl font-bold font-display tracking-wide">
                  {isDragActive ? (
                    <span className="text-primary">DROP TO SCAN</span>
                  ) : (
                    "Drag & Drop to Analyze"
                  )}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Images · Video · Audio · PDF &nbsp;·&nbsp; Max 5MB
                </p>
                <p className="text-xs text-muted-foreground/60 font-mono">
                  or click to browse files
                </p>
              </div>

              {/* Format badges */}
              <div className="flex gap-2 flex-wrap justify-center">
                {['PNG', 'JPG', 'MP4', 'MP3', 'PDF'].map(fmt => (
                  <span key={fmt} className="text-[10px] font-mono bg-secondary/50 border border-border/50 px-2 py-0.5 rounded text-muted-foreground">
                    {fmt}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {uploadError && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30 flex items-center gap-3 text-destructive"
        >
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{uploadError}</p>
        </motion.div>
      )}
    </div>
  );
}
