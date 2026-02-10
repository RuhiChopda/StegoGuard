import { useScans } from "@/hooks/use-scans";
import { Layout } from "@/components/Layout";
import { Link } from "wouter";
import { format } from "date-fns";
import { ShieldAlert, FileCheck, Search, SlidersHorizontal, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export default function History() {
  const { data: scans, isLoading } = useScans();
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<'all' | 'clean' | 'stego'>('all');

  const filteredScans = scans?.filter(scan => {
    const matchesSearch = scan.filename.toLowerCase().includes(filter.toLowerCase());
    const matchesStatus = statusFilter === 'all' || scan.verdict === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-display">SCAN LOGS</h1>
            <p className="text-muted-foreground">Historical record of all analyzed artifacts.</p>
          </div>
          <Link href="/">
             <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
               New Scan
             </Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-xl border border-border">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search filename..." 
              className="pl-9 bg-background border-border" 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <FilterButton 
              active={statusFilter === 'all'} 
              onClick={() => setStatusFilter('all')} 
              label="All" 
            />
            <FilterButton 
              active={statusFilter === 'clean'} 
              onClick={() => setStatusFilter('clean')} 
              label="Clean" 
              icon={<FileCheck className="w-3 h-3" />}
            />
            <FilterButton 
              active={statusFilter === 'stego'} 
              onClick={() => setStatusFilter('stego')} 
              label="Threats" 
              icon={<ShieldAlert className="w-3 h-3" />}
              variant="destructive"
            />
          </div>
        </div>

        {/* List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-20 text-muted-foreground animate-pulse">
              Retrieving encrypted logs...
            </div>
          ) : filteredScans?.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-border rounded-2xl bg-card/30">
              <p className="text-muted-foreground">No records found matching your criteria.</p>
            </div>
          ) : (
            filteredScans?.map((scan, index) => (
              <motion.div
                key={scan.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="group"
              >
                <Link href={`/scans/${scan.id}`}>
                  <div className={cn(
                    "flex flex-col md:flex-row items-center gap-4 p-4 rounded-xl border transition-all hover:bg-card/80 cursor-pointer",
                    scan.verdict === 'stego' 
                      ? "bg-destructive/5 border-destructive/20 hover:border-destructive/50" 
                      : "bg-card border-border hover:border-primary/40"
                  )}>
                    {/* Status Icon */}
                    <div className={cn(
                      "w-12 h-12 rounded-lg flex items-center justify-center shrink-0 border",
                      scan.verdict === 'stego' 
                        ? "bg-destructive/10 text-destructive border-destructive/20" 
                        : "bg-primary/10 text-primary border-primary/20"
                    )}>
                      {scan.verdict === 'stego' ? <ShieldAlert className="w-6 h-6" /> : <FileCheck className="w-6 h-6" />}
                    </div>

                    {/* Info */}
                    <div className="flex-1 text-center md:text-left">
                      <h3 className="font-bold font-mono text-lg">{scan.filename}</h3>
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>ID: #{scan.id.toString().padStart(6, '0')}</span>
                        <span>•</span>
                        <span>{format(new Date(scan.createdAt || new Date()), 'PPpp')}</span>
                        <span>•</span>
                        <span>{(scan.fileSize / 1024).toFixed(1)} KB</span>
                      </div>
                    </div>

                    {/* Metrics */}
                    <div className="flex items-center gap-8 font-mono text-sm">
                      <div className="text-center">
                         <div className="text-xs text-muted-foreground uppercase">Risk</div>
                         <div className={cn("font-bold", scan.riskScore > 50 ? "text-destructive" : "text-primary")}>
                           {scan.riskScore}
                         </div>
                      </div>
                      <div className="text-center hidden sm:block">
                         <div className="text-xs text-muted-foreground uppercase">Conf</div>
                         <div className="font-bold">{scan.confidence}%</div>
                      </div>
                    </div>

                    <ArrowRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-1" />
                  </div>
                </Link>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </Layout>
  );
}

function FilterButton({ active, onClick, label, icon, variant = "primary" }: any) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 border",
        active 
          ? variant === "destructive" 
             ? "bg-destructive/20 text-destructive border-destructive shadow-[0_0_10px_rgba(239,68,68,0.2)]" 
             : "bg-primary/20 text-primary border-primary shadow-[0_0_10px_rgba(34,197,94,0.2)]"
          : "bg-transparent border-transparent text-muted-foreground hover:bg-secondary hover:text-foreground"
      )}
    >
      {icon}
      {label}
    </button>
  )
}
