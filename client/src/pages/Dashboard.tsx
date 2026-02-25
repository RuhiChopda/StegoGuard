import { useStats, useScans } from "@/hooks/use-scans";
import { Layout } from "@/components/Layout";
import { UploadZone } from "@/components/UploadZone";
import { Shield, ShieldAlert, Activity, FileCheck, ArrowRight, Lock, ImageIcon, FileVideo, FileAudio, FileType } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const { data: stats } = useStats();
  const { data: recentScans } = useScans();

  const getFileIcon = (type: string, isStego: boolean) => {
    if (isStego) return <ShieldAlert className="w-5 h-5" />;
    switch (type) {
      case "video": return <FileVideo className="w-5 h-5" />;
      case "audio": return <FileAudio className="w-5 h-5" />;
      case "pdf": return <FileType className="w-5 h-5" />;
      default: return <ImageIcon className="w-5 h-5" />;
    }
  };

  return (
    <Layout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Section - Upload & Hero */}
        <div className="lg:col-span-2 space-y-8">
          <div className="space-y-4 relative">
            <div className="absolute -left-4 top-0 bottom-0 w-1 bg-primary/20 rounded-full" />
            <div className="space-y-1">
              <h1 className="text-4xl md:text-5xl font-black font-display text-glow uppercase tracking-tighter leading-none">
                Stegano<span className="text-primary">Guard</span>
              </h1>
              <p className="text-muted-foreground text-lg font-medium max-w-xl">
                Next-gen forensic analysis platform for detecting hidden payloads in digital media.
              </p>
            </div>
          </div>

          <div className="p-1 bg-gradient-to-br from-primary/20 via-border to-transparent rounded-2xl shadow-2xl">
            <UploadZone />
          </div>

          {/* Unique Selling Points */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-card/40 backdrop-blur-sm border border-border/50 rounded-xl space-y-2 group hover:border-primary/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Activity className="w-4 h-4 text-primary" />
              </div>
              <div>
                <div className="text-xs font-mono text-primary uppercase font-bold">Real-Time Forensics</div>
                <div className="text-xs text-muted-foreground leading-tight">Live bit-plane & entropy analysis.</div>
              </div>
            </div>
            <div className="p-4 bg-card/40 backdrop-blur-sm border border-border/50 rounded-xl space-y-2 group hover:border-primary/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <ImageIcon className="w-4 h-4 text-primary" />
              </div>
              <div>
                <div className="text-xs font-mono text-primary uppercase font-bold">Multi-Format</div>
                <div className="text-xs text-muted-foreground leading-tight">Images, Video, Audio, and PDFs.</div>
              </div>
            </div>
            <div className="p-4 bg-card/40 backdrop-blur-sm border border-border/50 rounded-xl space-y-2 group hover:border-primary/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Shield className="w-4 h-4 text-primary" />
              </div>
              <div>
                <div className="text-xs font-mono text-primary uppercase font-bold">Auto-Sanitize</div>
                <div className="text-xs text-muted-foreground leading-tight">Instant removal of hidden payloads.</div>
              </div>
            </div>
            <div className="p-4 bg-card/40 backdrop-blur-sm border border-border/50 rounded-xl space-y-2 group hover:border-primary/50 transition-colors">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Lock className="w-4 h-4 text-primary" />
              </div>
              <div>
                <div className="text-xs font-mono text-primary uppercase font-bold">Privacy First</div>
                <div className="text-xs text-muted-foreground leading-tight">Auto-deletion of clean history.</div>
              </div>
            </div>
          </div>

          {/* Recent Activity List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold flex items-center gap-2 font-display">
                <Activity className="w-5 h-5 text-primary" />
                Live Feed
              </h2>
              <Link href="/history" className="text-sm text-primary hover:underline flex items-center gap-1">
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            
            <div className="space-y-3">
              {recentScans?.slice(0, 5).map((scan, i) => (
                <motion.div 
                  key={scan.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={cn(
                    "flex items-center justify-between p-4 rounded-xl border transition-all hover:scale-[1.01] cursor-pointer group",
                    scan.verdict === 'stego' 
                      ? "bg-destructive/5 border-destructive/20 hover:border-destructive/40" 
                      : "bg-card border-border hover:border-primary/30"
                  )}
                >
                  <Link href={`/scans/${scan.id}`} className="flex items-center gap-4 flex-1">
                    <div className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
                      scan.verdict === 'stego' ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
                    )}>
                      {getFileIcon(scan.fileType, scan.verdict === 'stego')}
                    </div>
                    <div>
                      <p className="font-medium font-mono truncate max-w-[200px]">{scan.filename}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="uppercase font-bold">{scan.fileType}</span>
                        <span>•</span>
                        <span>{(scan.fileSize / 1024).toFixed(1)} KB</span>
                        <span>•</span>
                        <span>{formatDistanceToNow(new Date(scan.createdAt || new Date()), { addSuffix: true })}</span>
                      </div>
                    </div>
                  </Link>
                  
                  <div className="text-right">
                    <div className={cn(
                      "text-sm font-bold font-mono px-2 py-1 rounded inline-block",
                      scan.verdict === 'stego' ? "bg-destructive/20 text-destructive" : "bg-primary/10 text-primary"
                    )}>
                      {scan.verdict === 'stego' ? 'STEGO' : 'CLEAN'}
                    </div>
                    {scan.verdict === 'stego' && (
                      <p className="text-xs text-destructive mt-1 font-bold">BLOCKED</p>
                    )}
                  </div>
                </motion.div>
              ))}
              
              {!recentScans?.length && (
                <div className="p-8 text-center border border-dashed border-border rounded-xl text-muted-foreground">
                  No scans yet. Upload a file to begin.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Stats */}
        <div className="space-y-6">
          <div className="bg-card rounded-2xl border border-border p-6 shadow-lg">
            <h3 className="text-lg font-bold font-display mb-6 border-b border-border pb-2">SYSTEM METRICS</h3>
            <div className="space-y-6">
              
              {/* Stat 1 */}
              <div>
                <div className="flex justify-between text-sm mb-2 text-muted-foreground">
                  <span>Total Scans</span>
                  <span className="font-mono text-foreground">{stats?.totalScans || 0}</span>
                </div>
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-500" style={{ width: `${Math.min((stats?.totalScans || 0) * 10, 100)}%` }} />
                </div>
              </div>

              {/* Stat 2 */}
              <div>
                <div className="flex justify-between text-sm mb-2 text-muted-foreground">
                  <span>Threats Intercepted</span>
                  <span className="font-mono text-destructive font-bold">{stats?.blockedThreats || 0}</span>
                </div>
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-destructive transition-all duration-500" style={{ width: `${stats?.totalScans ? ((stats.blockedThreats / stats.totalScans) * 100) : 0}%` }} />
                </div>
              </div>

              {/* Stat 3 */}
              <div>
                <div className="flex justify-between text-sm mb-2 text-muted-foreground">
                  <span>Avg Risk Score</span>
                  <span className="font-mono text-accent">{stats?.avgRiskScore || 0}%</span>
                </div>
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-accent transition-all duration-500" style={{ width: `${stats?.avgRiskScore || 0}%` }} />
                </div>
              </div>

            </div>
          </div>

          {/* Status Card */}
          <div className="bg-gradient-to-br from-primary/10 to-transparent rounded-2xl border border-primary/20 p-6 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
               <Shield className="w-32 h-32" />
             </div>
             
             <div className="relative z-10">
               <div className="flex items-center gap-2 mb-2">
                 <Lock className="w-5 h-5 text-primary" />
                 <span className="font-bold text-primary font-display">REAL-TIME ENGINE ACTIVE</span>
               </div>
               <p className="text-sm text-muted-foreground">
                 Continuous monitoring active. Analysis runs instantly upon upload with zero-delay dashboard updates.
               </p>
               <div className="mt-4 flex items-center gap-2 text-xs font-mono text-primary/70">
                 <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                 Processing Cluster: US-EAST-NODE
               </div>
             </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
