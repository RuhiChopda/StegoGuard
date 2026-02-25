import { Link, useLocation } from "wouter";
import { Shield, LayoutDashboard, History, Settings, Activity, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/history", label: "Scan History", icon: History },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-background text-foreground bg-grid-pattern">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card/50 backdrop-blur-xl fixed h-full z-10 hidden md:flex flex-col shadow-2xl">
        <div className="p-6 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/20 rounded-lg border border-primary/30">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wider">STEGO<span className="text-primary">GUARD</span></h1>
              <p className="text-[10px] text-muted-foreground font-mono uppercase tracking-widest">Protection System</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                isActive 
                  ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_10px_rgba(34,197,94,0.1)]" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}>
                <item.icon className={cn("w-4 h-4", isActive && "text-primary")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 m-4 rounded-xl bg-card border border-border/50">
          <div className="flex items-center gap-2 mb-2 text-xs font-mono text-muted-foreground uppercase">
            <Activity className="w-3 h-3 text-primary animate-pulse" />
            System Status
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <div className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_rgba(34,197,94,0.8)] animate-pulse" />
            OPERATIONAL
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 relative overflow-x-hidden">
        {/* Header - Mobile Only */}
        <div className="md:hidden p-4 border-b border-border bg-card flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-bold">STEGOGUARD</span>
          </div>
          <div className="flex gap-2">
            {navItems.map(item => (
              <Link key={item.href} href={item.href} className={cn(
                "p-2 rounded-md",
                location === item.href ? "bg-primary/10 text-primary" : "text-muted-foreground"
              )}>
                <item.icon className="w-5 h-5" />
              </Link>
            ))}
          </div>
        </div>

        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {children}
        </div>
      </main>
    </div>
  );
}
