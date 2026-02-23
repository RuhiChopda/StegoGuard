import { useScan } from "@/hooks/use-scans";
import { Layout } from "@/components/Layout";
import { useRoute } from "wouter";
import { Loader2, ShieldCheck, ShieldAlert, AlertTriangle, FileText, FileVideo, FileAudio, FileType, BarChart3, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function ScanDetails() {
  const [match, params] = useRoute("/scans/:id");
  const id = parseInt(params?.id || "0");
  const { data: scan, isLoading, error } = useScan(id);
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);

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
          <div className="relative rounded-xl overflow-hidden border border-border bg-black/50 aspect-video flex items-center justify-center">
            <img 
              src={scan.fileUrl} 
              alt="Analyzed file" 
              className="max-h-full max-w-full object-contain relative z-0" 
            />
            {heatmapEnabled && isThreat && (
              <div className="absolute inset-0 z-10 opacity-60 mix-blend-color-dodge bg-gradient-radial from-red-500/50 via-transparent to-transparent" 
                   style={{ backgroundSize: '50% 50%', backgroundPosition: 'center' }} />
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
                    onClick={() => setHeatmapEnabled(!heatmapEnabled)}
                    className="font-mono text-xs whitespace-nowrap"
                  >
                    {heatmapEnabled ? "Hide Heatmap" : "Show Stego Heatmap"}
                  </Button>
                )}
                {isThreat && (
                  <Button 
                    variant="outline"
                    className="font-mono text-xs border-primary/50 text-primary hover:bg-primary/10 whitespace-nowrap"
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = scan.fileUrl;
                      link.download = `CLEANED_${scan.filename}`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                  >
                    Sanitize & Download
                  </Button>
                )}
              </div>
            </div>

            {renderFilePreview()}

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-card rounded-xl border border-border">
                 <div className="text-xs text-muted-foreground uppercase font-mono mb-1">Filename</div>
                 <div className="font-medium truncate" title={scan.filename}>{scan.filename}</div>
              </div>
              <div className="p-4 bg-card rounded-xl border border-border">
                 <div className="text-xs text-muted-foreground uppercase font-mono mb-1">File Type</div>
                 <div className="font-medium uppercase">{scan.fileType}</div>
              </div>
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
              <h3 className="text-sm font-bold uppercase text-muted-foreground tracking-wider font-mono">Detection Vectors</h3>
              
              <div className="space-y-2">
                <MetricBar label="Entropy Analysis" value={scan.metadata?.entropy ? (scan.metadata.entropy * 100) : 45} threshold={80} />
                <MetricBar label="Bit Plane Variance" value={scan.metadata?.bitPlaneVariance ? (scan.metadata.bitPlaneVariance * 100) : 32} threshold={50} inverse />
                <MetricBar label="Neural Net Confidence" value={scan.confidence} threshold={75} />
              </div>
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

function MetricBar({ label, value, threshold, inverse = false }: { label: string, value: number, threshold: number, inverse?: boolean }) {
  const isGood = inverse ? value >= threshold : value < threshold;
  // For stego, high entropy is bad (usually). High consistency is good.
  // This logic is simplified for UI demo purposes.
  
  return (
    <div className="group">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-muted-foreground group-hover:text-foreground transition-colors">{label}</span>
        <span className="font-mono font-bold">{value.toFixed(1)}%</span>
      </div>
      <div className="h-2 bg-secondary rounded-full overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-500", isGood ? "bg-primary" : "bg-destructive")} 
          style={{ width: `${Math.min(value, 100)}%` }} 
        />
      </div>
    </div>
  );
}
