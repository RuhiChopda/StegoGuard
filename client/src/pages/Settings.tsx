import { Layout } from "@/components/Layout";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Bell, Database, Save, CheckCircle2, RotateCcw, Loader2, AlertTriangle } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

export const SETTINGS_KEY = "stegoguard_settings";

export interface StegoSettings {
  riskThreshold: number;
  deepScan: boolean;
  heuristicAnalysis: boolean;
  autoClearClean: boolean;
  dashboardAlerts: boolean;
}

export const DEFAULT_SETTINGS: StegoSettings = {
  riskThreshold: 55,
  deepScan: true,
  heuristicAnalysis: true,
  autoClearClean: true,
  dashboardAlerts: true,
};

export function loadSettings(): StegoSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function Settings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<StegoSettings>(loadSettings());
  const [saved, setSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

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

  const update = (key: keyof StegoSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    setSaved(true);
    toast({
      title: "Settings Saved",
      description: `Risk threshold set to ${settings.riskThreshold}%. New uploads will use these settings.`,
    });
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    setSaved(false);
    toast({ title: "Settings Reset", description: "All settings restored to defaults." });
  };

  const verdictLabel = settings.riskThreshold <= 35
    ? "High Sensitivity — more false positives"
    : settings.riskThreshold >= 75
    ? "Low Sensitivity — may miss subtle threats"
    : "Balanced — recommended";

  return (
    <Layout>
      <div className="max-w-2xl space-y-8">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-bold font-display tracking-tight">SYSTEM CONFIGURATION</h1>
            <p className="text-muted-foreground text-sm mt-1">Settings are applied to all new uploads.</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="font-mono text-xs gap-1"
              data-testid="button-reset-settings"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              className={cn(
                "font-mono text-xs gap-1 transition-all",
                saved ? "bg-green-600 hover:bg-green-600" : "bg-primary hover:bg-primary/90"
              )}
              data-testid="button-save-settings"
            >
              {saved ? <CheckCircle2 className="w-3 h-3" /> : <Save className="w-3 h-3" />}
              {saved ? "Saved" : "Save Settings"}
            </Button>
          </div>
        </div>

        <div className="grid gap-5">

          {/* Detection Thresholds */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <CardTitle className="text-base font-display">Detection Sensitivity</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Controls the risk score threshold that triggers a STEGO verdict.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">

              {/* Risk Threshold Slider */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label className="text-sm">Risk Score Threshold</Label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-primary font-bold text-lg">{settings.riskThreshold}</span>
                    <span className="text-muted-foreground text-xs">/100</span>
                  </div>
                </div>
                <Slider
                  value={[settings.riskThreshold]}
                  onValueChange={([v]) => update('riskThreshold', v)}
                  min={10}
                  max={90}
                  step={5}
                  className="py-2"
                  data-testid="slider-threshold"
                />
                <div className="flex justify-between text-xs text-muted-foreground font-mono">
                  <span>10 — Very Strict</span>
                  <span className={cn(
                    "font-semibold",
                    settings.riskThreshold <= 35 ? "text-destructive" :
                    settings.riskThreshold >= 75 ? "text-yellow-400" : "text-primary"
                  )}>{verdictLabel}</span>
                  <span>90 — Lenient</span>
                </div>
                <div className="bg-secondary/30 rounded-lg p-3 text-xs text-muted-foreground font-mono">
                  Files with risk score <span className="text-foreground font-bold">&gt; {settings.riskThreshold}</span> will be classified as{" "}
                  <span className="text-destructive font-bold">STEGO</span>. Currently at default ({DEFAULT_SETTINGS.riskThreshold}).
                </div>
              </div>

              <div className="space-y-4 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Deep Scan Mode</Label>
                    <p className="text-xs text-muted-foreground">Full LSB bit-plane analysis on all channels</p>
                  </div>
                  <Switch
                    checked={settings.deepScan}
                    onCheckedChange={(v) => update('deepScan', v)}
                    data-testid="switch-deep-scan"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Heuristic Analysis</Label>
                    <p className="text-xs text-muted-foreground">Entropy anomaly detection for unknown patterns</p>
                  </div>
                  <Switch
                    checked={settings.heuristicAnalysis}
                    onCheckedChange={(v) => update('heuristicAnalysis', v)}
                    data-testid="switch-heuristic"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Alerts */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-accent" />
                <CardTitle className="text-base font-display">Alerts</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm">Dashboard Real-Time Alerts</Label>
                  <p className="text-xs text-muted-foreground">Show threat banners on the dashboard</p>
                </div>
                <Switch
                  checked={settings.dashboardAlerts}
                  onCheckedChange={(v) => update('dashboardAlerts', v)}
                  data-testid="switch-alerts"
                />
              </div>
            </CardContent>
          </Card>

          {/* Data Retention */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-muted-foreground" />
                <CardTitle className="text-base font-display">Data Retention</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm">Auto-Delete Clean Scans</Label>
                  <p className="text-xs text-muted-foreground">Remove CLEAN files from history after 24 hours</p>
                </div>
                <Switch
                  checked={settings.autoClearClean}
                  onCheckedChange={(v) => update('autoClearClean', v)}
                  data-testid="switch-auto-clear"
                />
              </div>

              <div className="pt-4 border-t border-border space-y-3">
                <p className="text-xs text-muted-foreground">
                  This permanently removes all scan records and uploaded files from the database.
                </p>
                {!confirmClear ? (
                  <Button
                    variant="destructive"
                    className="w-full sm:w-auto font-mono text-xs"
                    onClick={() => setConfirmClear(true)}
                    data-testid="button-clear-history"
                  >
                    Clear All History
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                    <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                    <span className="text-xs font-mono text-destructive flex-1">This cannot be undone. Confirm deletion?</span>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="font-mono text-xs"
                      onClick={() => clearMutation.mutate()}
                      disabled={clearMutation.isPending}
                      data-testid="button-confirm-clear"
                    >
                      {clearMutation.isPending ? <><Loader2 className="w-3 h-3 mr-1 animate-spin" />Deleting...</> : "Yes, Delete All"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="font-mono text-xs"
                      onClick={() => setConfirmClear(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </Layout>
  );
}
