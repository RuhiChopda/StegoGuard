import { useScan } from "@/hooks/use-scans";
import { Layout } from "@/components/Layout";
import { useRoute } from "wouter";
import { Loader2, ShieldCheck, ShieldAlert, AlertTriangle, FileText, FileVideo, FileAudio, FileType, Lock, Download, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function ScanDetails() {
  const [match, params] = useRoute("/scans/:id");
  const id = parseInt(params?.id || "0");
  const { data: scan, isLoading, error } = useScan(id);
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);
  const [sanitizing, setSanitizing] = useState(false);
  const [sanitized, setSanitized] = useState(false);
  const [heatmapData, setHeatmapData] = useState<string | null>(null);
  const [loadingHeatmap, setLoadingHeatmap] = useState(false);
  const { toast } = useToast();

  const [heatmapStats, setHeatmapStats] = useState<{ hotspotCount: number; avgSuspicion: number; top10AvgSuspicion: number; globalLsbFraction: number } | null>(null);

  const handleToggleHeatmap = async () => {
    if (heatmapEnabled) {
      setHeatmapEnabled(false);
      return;
    }
    if (heatmapData) {
      setHeatmapEnabled(true);
      return;
    }
    setLoadingHeatmap(true);
    try {
      const res = await fetch(`/api/scans/${id}/heatmap`);
      if (!res.ok) throw new Error("Heatmap generation failed");
      const data = await res.json();
      setHeatmapData(`data:image/png;base64,${data.heatmapBase64}`);
      setHeatmapStats({ hotspotCount: data.hotspotCount, avgSuspicion: data.avgSuspicion, top10AvgSuspicion: data.top10AvgSuspicion, globalLsbFraction: data.globalLsbFraction });
      setHeatmapEnabled(true);
      toast({ title: "LSB Heatmap Generated", description: `${data.hotspotCount} anomalous regions detected. Top 10% zone avg suspicion: ${(data.top10AvgSuspicion * 100).toFixed(0)}%.` });
    } catch (err: any) {
      toast({ title: "Heatmap Failed", description: err.message, variant: "destructive" });
    } finally {
      setLoadingHeatmap(false);
    }
  };

  const handleSanitize = async () => {
    if (!scan) return;
    setSanitizing(true);
    try {
      const res = await fetch(`/api/scans/${scan.id}/sanitize`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Sanitization failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `SANITIZED_${scan.filename.replace(/\.[^/.]+$/, '')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setSanitized(true);
      toast({ title: "File Sanitized", description: "EXIF metadata stripped and LSB payload zeroed. Clean file downloaded." });
    } catch (err: any) {
      toast({ title: "Sanitization Failed", description: err.message, variant: "destructive" });
    } finally {
      setSanitizing(false);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
      </Layout>
    );
  }

  if (error || !scan) {
    return (
      <Layout>
        <div className="text-center py-20">
          <AlertTriangle className="w-16 h-16 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold">Scan Not Found</h2>
          <p className="text-muted-foreground">The requested scan ID does not exist.</p>
        </div>
      </Layout>
    );
  }

  const isThreat = scan.verdict === 'stego';
  const riskColor = isThreat ? '#ef4444' : '#22c55e'; // red or green

  // Gauge data
  const gaugeData = [
    { name: 'Risk', value: scan.riskScore },
    { name: 'Safe', value: 100 - scan.riskScore },
  ];

  const renderFilePreview = () => {
    switch (scan.fileType) {
      case "image":
        return (
          <div className="space-y-2">
            <div className="relative rounded-xl overflow-hidden border border-border bg-black/50 aspect-video flex items-center justify-center">
              <img 
                src={scan.fileUrl} 
                alt="Analyzed file" 
                className="max-h-full max-w-full object-contain relative z-0 w-full h-full" 
              />
              {heatmapEnabled && heatmapData && (
                <motion.img
                  src={heatmapData}
                  alt="Stego heatmap overlay"
                  className="absolute inset-0 w-full h-full object-cover z-10 opacity-75"
                  style={{ mixBlendMode: "screen" }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.75 }}
                  transition={{ duration: 0.4 }}
                />
              )}
              {heatmapEnabled && heatmapData && (
                <div className="absolute top-2 left-2 z-20 bg-black/80 text-xs font-mono px-2 py-1 rounded text-yellow-400 border border-yellow-500/30 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse inline-block" />
                  LSB ANOMALY MAP ACTIVE
                </div>
              )}
            </div>

            {heatmapEnabled && heatmapStats && (
              <motion.div
                className="rounded-xl border border-border bg-card p-3 space-y-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center justify-between text-xs font-mono text-muted-foreground mb-1">
                  <span>HEATMAP ANALYSIS</span>
                  <span className="text-yellow-400">{heatmapStats.hotspotCount} anomalous zones</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="bg-secondary/30 rounded p-2 text-center">
                    <div className="text-muted-foreground mb-1">Avg Suspicion</div>
                    <div className="font-bold font-mono text-primary">{(heatmapStats.avgSuspicion * 100).toFixed(1)}%</div>
                  </div>
                  <div className="bg-secondary/30 rounded p-2 text-center">
                    <div className="text-muted-foreground mb-1">Top 10% Zone</div>
                    <div className={cn("font-bold font-mono", heatmapStats.top10AvgSuspicion > 0.7 ? "text-destructive" : "text-yellow-400")}>
                      {(heatmapStats.top10AvgSuspicion * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="bg-secondary/30 rounded p-2 text-center">
                    <div className="text-muted-foreground mb-1">Global LSB</div>
                    <div className="font-bold font-mono text-foreground">{(heatmapStats.globalLsbFraction * 100).toFixed(1)}%</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 pt-1">
                  <span className="text-xs text-muted-foreground font-mono mr-1">LEGEND</span>
                  <div className="flex-1 h-3 rounded overflow-hidden" style={{
                    background: "linear-gradient(to right, #0080c8, #00c8c8, #00c800, #c8c800, #ff6600, #ff0000)"
                  }} />
                  <div className="flex justify-between text-xs font-mono text-muted-foreground w-full max-w-24 ml-1">
                    <span>Clean</span>
                    <span>Risk</span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        );
      case "video":
        return (
          <div className="relative rounded-xl overflow-hidden border border-border bg-black/50 aspect-video flex items-center justify-center">
            <video 
              src={scan.fileUrl} 
              controls 
              className="max-h-full max-w-full" 
            />
          </div>
        );
      case "audio":
        return (
          <div className="relative rounded-xl overflow-hidden border border-border bg-card p-12 aspect-video flex flex-col items-center justify-center gap-4">
            <FileAudio className="w-24 h-24 text-primary opacity-20" />
            <audio 
              src={scan.fileUrl} 
              controls 
              className="w-full max-w-md" 
            />
          </div>
        );
      case "pdf":
        return (
          <div className="relative rounded-xl overflow-hidden border border-border bg-card p-12 aspect-video flex flex-col items-center justify-center gap-4">
            <FileType className="w-24 h-24 text-primary opacity-20" />
            <div className="text-center">
              <p className="font-mono text-sm mb-4">PDF Document Analysis Ready</p>
              <Button asChild variant="outline">
                <a href={scan.fileUrl} target="_blank" rel="noopener noreferrer">View Document</a>
              </Button>
            </div>
          </div>
        );
      default:
        return (
          <div className="relative rounded-xl overflow-hidden border border-border bg-black/50 aspect-video flex items-center justify-center">
            <FileText className="w-12 h-12 text-muted-foreground" />
          </div>
        );
    }
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header Banner */}
        <div className={cn(
          "w-full p-6 rounded-2xl border flex flex-col md:flex-row items-center justify-between gap-6",
          isThreat 
            ? "bg-destructive/10 border-destructive/30 border-glow-red" 
            : "bg-primary/5 border-primary/20 border-glow"
        )}>
          <div className="flex items-center gap-4">
            <div className={cn(
              "p-4 rounded-full border-2",
              isThreat ? "bg-destructive/20 border-destructive text-destructive" : "bg-primary/20 border-primary text-primary"
            )}>
              {isThreat ? <ShieldAlert className="w-10 h-10" /> : <ShieldCheck className="w-10 h-10" />}
            </div>
            <div>
              <h1 className="text-3xl font-bold font-display tracking-wider uppercase">
                {isThreat ? "STEGO DETECTED" : "CLEAN FILE"}
              </h1>
              <p className="text-lg opacity-80 font-mono">
                {isThreat ? "Potential hidden payload detected." : "No anomalies found in data stream."}
              </p>
            </div>
          </div>
          
          <div className="text-right font-mono">
             <div className="text-sm opacity-70 uppercase tracking-widest mb-1">Confidence Score</div>
             <div className="text-4xl font-bold">{scan.confidence}%</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* Artifact Analysis Viewer */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-bold font-display">Artifact Analysis</h2>
              <div className="flex flex-wrap gap-2">
                {scan.fileType === "image" && (
                  <Button 
                    variant={heatmapEnabled ? "default" : "outline"} 
                    onClick={handleToggleHeatmap}
                    disabled={loadingHeatmap}
                    className="font-mono text-xs whitespace-nowrap"
                    data-testid="button-heatmap"
                  >
                    {loadingHeatmap ? (
                      <><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Analyzing...</>
                    ) : heatmapEnabled ? "Hide Heatmap" : "Show LSB Heatmap"}
                  </Button>
                )}
                {isThreat && scan.fileType === 'image' && (
                  <Button 
                    variant="outline"
                    className={cn(
                      "font-mono text-xs whitespace-nowrap transition-all",
                      sanitized 
                        ? "border-green-500/50 text-green-400 hover:bg-green-500/10"
                        : "border-primary/50 text-primary hover:bg-primary/10"
                    )}
                    onClick={handleSanitize}
                    disabled={sanitizing}
                    data-testid="button-sanitize"
                  >
                    {sanitizing ? (
                      <><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Sanitizing...</>
                    ) : sanitized ? (
                      <><CheckCircle2 className="w-3 h-3 mr-1" /> Sanitized</>
                    ) : (
                      <><Download className="w-3 h-3 mr-1" /> Sanitize & Download</>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {renderFilePreview()}

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-card rounded-xl border border-border">
                 <div className="text-xs text-muted-foreground uppercase font-mono mb-1">Filename</div>
                 <div className="font-medium text-sm truncate" title={scan.filename}>{scan.filename}</div>
              </div>
              <div className="p-3 bg-card rounded-xl border border-border">
                 <div className="text-xs text-muted-foreground uppercase font-mono mb-1">File Type</div>
                 <div className="font-medium uppercase text-sm">{scan.fileType}</div>
              </div>
              {(scan.metadata?.dimensions || scan.metadata?.imageDimensions) && (
                <div className="p-3 bg-card rounded-xl border border-border">
                  <div className="text-xs text-muted-foreground uppercase font-mono mb-1">Dimensions</div>
                  <div className="font-medium text-sm font-mono">{scan.metadata.dimensions ?? scan.metadata.imageDimensions}</div>
                </div>
              )}
              <div className="p-3 bg-card rounded-xl border border-border">
                 <div className="text-xs text-muted-foreground uppercase font-mono mb-1">File Size</div>
                 <div className="font-medium text-sm font-mono">{(scan.fileSize / 1024).toFixed(1)} KB</div>
              </div>
              {scan.metadata?.hasExif !== undefined && (
                <div className="p-3 bg-card rounded-xl border border-border col-span-2">
                  <div className="text-xs text-muted-foreground uppercase font-mono mb-1">EXIF Metadata</div>
                  <div className={cn("font-bold text-sm font-mono", scan.metadata.hasExif ? "text-destructive" : "text-primary")}>
                    {scan.metadata.hasExif ? "PRESENT (risk factor)" : "None detected"}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Technical Metrics */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold font-display">Risk Assessment</h2>
            
            <div className="bg-card rounded-xl border border-border p-6 relative">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-lg font-bold">Risk Score</h3>
                  <p className="text-muted-foreground text-sm">Calculated threat probability</p>
                </div>
                <div className={cn("text-3xl font-bold font-mono", isThreat ? "text-destructive" : "text-primary")}>
                  {scan.riskScore}/100
                </div>
              </div>

              {/* Chart */}
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={gaugeData}
                      cx="50%"
                      cy="100%"
                      startAngle={180}
                      endAngle={0}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      <Cell key="risk" fill={riskColor} />
                      <Cell key="safe" fill="#334155" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                {/* Needle base */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-sm font-mono text-muted-foreground">
                  0 ---------------- 100
                </div>
              </div>
            </div>

            {/* Analysis Details */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase text-muted-foreground tracking-wider font-mono">Detection Vectors</h3>
                <span className="text-xs font-mono text-muted-foreground/60">{scan.analysisMethod}</span>
              </div>
              
              <div className="space-y-2">
                {scan.metadata?.blockSuspicion !== undefined ? (
                  <>
                    <MetricBar label="Block-Level LSB Uniformity" value={scan.metadata.blockSuspicion * 100} threshold={50} tooltip="Measures the fraction of 32×32 pixel blocks whose LSB distribution has converged toward 50/50 (the signature of embedded data)" />
                    <MetricBar label="LSB Fraction Suspicion" value={scan.metadata.lsbSuspicion * 100} threshold={50} tooltip="How close the image's overall LSB-1 fraction is to 0.5. Natural images deviate significantly; stego images converge." />
                    <MetricBar label="Inter-Channel Correlation" value={scan.metadata.correlationSuspicion * 100} threshold={50} tooltip="Natural images have correlated RGB LSBs. Independent embedding breaks this correlation." />
                  </>
                ) : (
                  <>
                    <MetricBar label="File Entropy" value={scan.metadata?.entropy ? (scan.metadata.entropy * 100) : 45} threshold={90} />
                    <MetricBar label="LSB Suspicion" value={scan.metadata?.lsbSuspicion ? (scan.metadata.lsbSuspicion * 100) : 20} threshold={55} />
                    <MetricBar label="Bit Plane Variance" value={scan.metadata?.bitPlaneVariance ? Math.min(scan.metadata.bitPlaneVariance * 1000, 100) : 32} threshold={40} />
                  </>
                )}
                <MetricBar label="Model Confidence" value={scan.confidence} threshold={75} />
              </div>

              {scan.metadata?.lsbFractionR !== undefined && (
                <div className="grid grid-cols-3 gap-2 pt-2">
                  {(['R','G','B'] as const).map((ch, i) => {
                    const frac = [scan.metadata.lsbFractionR, scan.metadata.lsbFractionG, scan.metadata.lsbFractionB][i];
                    const nat = Math.abs((frac ?? 0.5) - 0.5);
                    return (
                      <div key={ch} className="bg-secondary/30 rounded-lg p-2 text-center">
                        <div className="text-xs text-muted-foreground font-mono mb-1">LSB {ch}</div>
                        <div className={cn("text-sm font-bold font-mono", nat < 0.05 ? "text-destructive" : nat < 0.12 ? "text-yellow-400" : "text-primary")}>
                          {((frac ?? 0.5) * 100).toFixed(1)}%
                        </div>
                        <div className="text-xs text-muted-foreground">1-bits</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {isThreat && (
               <div className="bg-destructive/20 border border-destructive p-4 rounded-xl flex items-start gap-3">
                 <Lock className="w-5 h-5 text-destructive mt-0.5" />
                 <div>
                   <h4 className="font-bold text-destructive">Prevention Protocol Active</h4>
                   <p className="text-sm text-destructive-foreground/80 mt-1">
                     This file has been quarantined. The hidden payload was not extracted to prevent execution of potential malicious code.
                   </p>
                 </div>
               </div>
            )}

            <div className="bg-secondary/20 border border-secondary/50 p-4 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-primary">
                <ShieldAlert className="w-5 h-5" />
                <h3 className="font-bold uppercase tracking-wider font-mono text-sm">Verdict vs Risk Score</h3>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <span className="text-primary font-bold">Verdict:</span> This is the final classification. 
                  <span className="text-destructive font-bold ml-1">STEGO</span> means the system is confident a hidden payload exists. 
                  <span className="text-green-500 font-bold ml-1">CLEAN</span> means no steganography was detected.
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <span className="text-primary font-bold">Risk Score:</span> This is the <span className="italic">probability</span> (0-100) that the file contains a threat. A score of 69 means there is a 69% chance the file is malicious based on technical anomalies.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function MetricBar({ label, value, threshold, inverse = false, tooltip }: { label: string, value: number, threshold: number, inverse?: boolean, tooltip?: string }) {
  const isGood = inverse ? value >= threshold : value < threshold;
  return (
    <div className="group" title={tooltip}>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-muted-foreground group-hover:text-foreground transition-colors cursor-default">{label}</span>
        <span className="font-mono font-bold">{value.toFixed(1)}%</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <motion.div
          className={cn("h-full", isGood ? "bg-primary" : "bg-destructive")}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(value, 100)}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
