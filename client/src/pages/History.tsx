import { useScans } from "@/hooks/use-scans";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
import { ShieldAlert, FileCheck, Search, ImageIcon, FileVideo, FileAudio, FileType, ArrowRight, Filter, Loader2, Trash2, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const FILE_TYPE_ICONS: Record<string, any> = {
  image: ImageIcon,
  video: FileVideo,
  audio: FileAudio,
  pdf: FileType,
};

export default function History() {
  const { data: scans, isLoading } = useScans();
  const [search, setSearch] = useState("");
  const [verdictFilter, setVerdictFilter] = useState<'all' | 'clean' | 'stego'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video' | 'audio' | 'pdf'>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const { toast } = useToast();

  const clearMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", "/api/scans"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setConfirmClear(false);
      toast({ title: "History Cleared", description: "All scan records have been permanently deleted." });
    },
    onError: (err: any) => {
      toast({ title: "Failed to clear", description: err.message, variant: "destructive" });
    }
  });

  const filteredScans = useMemo(() => {
    return scans?.filter(scan => {
      const matchesSearch = scan.filename.toLowerCase().includes(search.toLowerCase());
      const matchesVerdict = verdictFilter === 'all' || scan.verdict === verdictFilter;
      const matchesType = typeFilter === 'all' || scan.fileType === typeFilter;
      return matchesSearch && matchesVerdict && matchesType;
    }) ?? [];
  }, [scans, search, verdictFilter, typeFilter]);

  const totalThreats = scans?.filter(s => s.verdict === 'stego').length ?? 0;
  const totalClean = scans?.filter(s => s.verdict === 'clean').length ?? 0;
  const avgRisk = scans?.length ? Math.round(scans.reduce((acc, s) => acc + s.riskScore, 0) / scans.length) : 0;

  return (
    <Layout>
      <div className="space-y-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-display tracking-tight">SCAN LOGS</h1>
            <p className="text-muted-foreground text-sm">
              {scans?.length ?? 0} total records &mdash; {filteredScans.length} shown
            </p>
          </div>
          <div className="flex gap-2">
            {(scans?.length ?? 0) > 0 && !confirmClear && (
              <Button
                variant="outline"
                className="font-mono text-sm border-destructive/40 text-destructive hover:bg-destructive/10"
                onClick={() => setConfirmClear(true)}
                data-testid="button-clear-history"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Clear All
              </Button>
            )}
            {confirmClear && (
              <motion.div
                className="flex items-center gap-2 bg-destructive/10 border border-destructive/40 rounded-lg px-3 py-1.5"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                <span className="text-xs font-mono text-destructive">Delete all {scans?.length} records?</span>
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-6 px-2 text-xs font-mono"
                  onClick={() => clearMutation.mutate()}
                  disabled={clearMutation.isPending}
                  data-testid="button-confirm-clear"
                >
                  {clearMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Confirm"}
                </Button>
                <button
                  className="text-xs text-muted-foreground hover:text-foreground font-mono"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </button>
              </motion.div>
            )}
            <Link href="/">
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-mono text-sm" data-testid="link-new-scan">
                + New Scan
              </Button>
            </Link>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-card border border-border rounded-xl p-4 text-center">
            <div className="text-2xl font-bold font-mono">{scans?.length ?? 0}</div>
            <div className="text-xs text-muted-foreground uppercase font-mono mt-1">Total Scans</div>
          </div>
          <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold font-mono text-destructive">{totalThreats}</div>
            <div className="text-xs text-muted-foreground uppercase font-mono mt-1">Threats</div>
          </div>
          <div className="bg-primary/10 border border-primary/30 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold font-mono text-primary">{avgRisk}%</div>
            <div className="text-xs text-muted-foreground uppercase font-mono mt-1">Avg Risk</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-card/50 backdrop-blur-sm border border-border rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono uppercase">
            <Filter className="w-3 h-3" /> Filters
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search filename..."
                className="pl-9 bg-background border-border font-mono text-sm h-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {/* Verdict filters */}
              {(['all', 'clean', 'stego'] as const).map(v => (
                <FilterChip
                  key={v}
                  active={verdictFilter === v}
                  onClick={() => setVerdictFilter(v)}
                  label={v === 'all' ? 'All Verdicts' : v === 'stego' ? 'Threats' : 'Clean'}
                  variant={v === 'stego' ? 'red' : 'green'}
                  icon={v === 'stego' ? <ShieldAlert className="w-3 h-3" /> : v === 'clean' ? <FileCheck className="w-3 h-3" /> : undefined}
                />
              ))}
            </div>
          </div>
          {/* File type filters */}
          <div className="flex flex-wrap gap-2">
            {(['all', 'image', 'video', 'audio', 'pdf'] as const).map(t => {
              const Icon = t !== 'all' ? FILE_TYPE_ICONS[t] : null;
              return (
                <FilterChip
                  key={t}
                  active={typeFilter === t}
                  onClick={() => setTypeFilter(t)}
                  label={t === 'all' ? 'All Types' : t.toUpperCase()}
                  icon={Icon ? <Icon className="w-3 h-3" /> : undefined}
                />
              );
            })}
          </div>
        </div>

        {/* Table Header */}
        {!isLoading && filteredScans.length > 0 && (
          <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_80px_80px_40px] gap-4 px-4 text-xs font-mono uppercase text-muted-foreground">
            <span>File</span>
            <span>Date</span>
            <span>Type</span>
            <span className="text-center">Risk</span>
            <span className="text-center">Verdict</span>
            <span />
          </div>
        )}

        {/* Records */}
        <div className="space-y-2">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <span className="font-mono text-sm">Retrieving encrypted logs...</span>
            </div>
          ) : filteredScans.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-border rounded-2xl bg-card/20">
              <Search className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
              <p className="text-muted-foreground font-mono text-sm">No records match your filters.</p>
            </div>
          ) : (
            <AnimatePresence>
              {filteredScans.map((scan, index) => {
                const Icon = FILE_TYPE_ICONS[scan.fileType] ?? ImageIcon;
                const isStego = scan.verdict === 'stego';
                return (
                  <motion.div
                    key={scan.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ delay: Math.min(index * 0.03, 0.3) }}
                  >
                    <Link href={`/scans/${scan.id}`} data-testid={`row-scan-${scan.id}`}>
                      <div className={cn(
                        "group grid grid-cols-[1fr_auto] md:grid-cols-[2fr_1fr_1fr_80px_80px_40px] gap-4 items-center p-4 rounded-xl border transition-all cursor-pointer",
                        isStego
                          ? "bg-destructive/5 border-destructive/20 hover:border-destructive/50 hover:bg-destructive/10"
                          : "bg-card/50 border-border hover:border-primary/40 hover:bg-card"
                      )}>
                        {/* File Info */}
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={cn(
                            "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                            isStego ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"
                          )}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono font-semibold text-sm truncate">{scan.filename}</p>
                            <p className="text-xs text-muted-foreground font-mono">#{scan.id.toString().padStart(5, '0')} · {(scan.fileSize / 1024).toFixed(1)} KB</p>
                          </div>
                        </div>

                        {/* Date - hidden on mobile */}
                        <div className="hidden md:block text-xs text-muted-foreground font-mono">
                          <div>{format(new Date(scan.createdAt || new Date()), 'MMM d, yyyy')}</div>
                          <div className="opacity-60">{formatDistanceToNow(new Date(scan.createdAt || new Date()), { addSuffix: true })}</div>
                        </div>

                        {/* Type */}
                        <div className="hidden md:block">
                          <span className="text-xs font-mono uppercase bg-secondary/50 px-2 py-1 rounded-md text-muted-foreground">
                            {scan.fileType}
                          </span>
                        </div>

                        {/* Risk Score with mini bar */}
                        <div className="hidden md:block text-center">
                          <div className={cn(
                            "text-sm font-bold font-mono",
                            scan.riskScore > 65 ? "text-destructive" : scan.riskScore > 35 ? "text-yellow-400" : "text-primary"
                          )}>
                            {scan.riskScore}
                          </div>
                          <div className="h-1 w-full bg-secondary rounded-full mt-1 overflow-hidden">
                            <div
                              className={cn("h-full rounded-full", scan.riskScore > 65 ? "bg-destructive" : scan.riskScore > 35 ? "bg-yellow-400" : "bg-primary")}
                              style={{ width: `${scan.riskScore}%` }}
                            />
                          </div>
                        </div>

                        {/* Verdict badge */}
                        <div className="hidden md:flex justify-center">
                          <span className={cn(
                            "text-xs font-bold font-mono px-2 py-1 rounded-md",
                            isStego ? "bg-destructive/20 text-destructive" : "bg-primary/10 text-primary"
                          )}>
                            {isStego ? "STEGO" : "CLEAN"}
                          </span>
                        </div>

                        {/* Arrow */}
                        <div className="hidden md:flex justify-center">
                          <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all group-hover:translate-x-1" />
                        </div>

                        {/* Mobile verdict */}
                        <div className="flex md:hidden items-center gap-2">
                          <span className={cn(
                            "text-xs font-bold font-mono px-2 py-1 rounded-md",
                            isStego ? "bg-destructive/20 text-destructive" : "bg-primary/10 text-primary"
                          )}>
                            {isStego ? "STEGO" : "CLEAN"}
                          </span>
                          <ArrowRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>
    </Layout>
  );
}

function FilterChip({ active, onClick, label, icon, variant = 'default' }: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
  variant?: 'default' | 'red' | 'green';
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all flex items-center gap-1.5 border",
        active
          ? variant === 'red'
            ? "bg-destructive/20 text-destructive border-destructive/50"
            : variant === 'green'
            ? "bg-primary/20 text-primary border-primary/50"
            : "bg-secondary text-foreground border-secondary"
          : "bg-transparent border-transparent text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
