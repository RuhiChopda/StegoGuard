import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileSearch, ShieldCheck, ShieldAlert, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUploadScan } from "@/hooks/use-scans";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

export function UploadZone() {
  const [_, setLocation] = useLocation();
  const { mutateAsync: uploadFile, isPending } = useUploadScan();
  const [uploadError, setUploadError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    setUploadError(null);
    
    try {
      const file = acceptedFiles[0];
      const result = await uploadFile(file);
      // Navigate to results page after short delay for effect
      setTimeout(() => {
        setLocation(`/scans/${result.id}`);
      }, 1000);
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
        className={cn(
          "relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer h-64 flex flex-col items-center justify-center text-center p-8",
          isDragActive 
            ? "border-primary bg-primary/5 shadow-[0_0_30px_rgba(34,197,94,0.1)] scale-[1.01]" 
            : "border-border hover:border-primary/50 hover:bg-card/50 bg-card/30",
          isPending && "pointer-events-none opacity-90 border-primary"
        )}
      >
        <input {...getInputProps()} />
        
        <AnimatePresence mode="wait">
          {isPending ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm z-10"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full animate-pulse" />
                <Loader2 className="w-16 h-16 text-primary animate-spin relative z-10" />
              </div>
              <h3 className="mt-6 text-xl font-display font-bold text-primary animate-pulse">ANALYZING ARTIFACT</h3>
              <div className="mt-2 font-mono text-sm text-muted-foreground flex flex-col items-center gap-1">
                <span>Checking bit planes...</span>
                <span>Calculating entropy...</span>
                <span className="text-primary/70">Running neural network...</span>
              </div>
              
              {/* Scanning visual effect line */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="w-full h-1 bg-primary/50 blur-[2px] absolute top-0 animate-[scan_2s_linear_infinite]" />
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="p-4 rounded-full bg-secondary/50 border border-border group-hover:border-primary/50 group-hover:scale-110 transition-all duration-300">
                <Upload className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold font-display tracking-wide">
                  {isDragActive ? "DROP TO SCAN" : "Drag & Drop File"}
                </h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                  Supports Images, Videos, Audio, and PDFs. Max 10MB. 
                  <br />Analysis typically takes 2-5 seconds.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Decorative corner markers */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary/30 m-2" />
        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary/30 m-2" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary/30 m-2" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary/30 m-2" />
      </div>
      
      {uploadError && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-4 p-4 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center gap-3 text-destructive"
        >
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{uploadError}</p>
        </motion.div>
      )}
    </div>
  );
}
