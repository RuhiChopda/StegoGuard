import { Layout } from "@/components/Layout";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Bell, Lock, Database } from "lucide-react";

export default function Settings() {
  return (
    <Layout>
      <div className="max-w-4xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-display">SYSTEM CONFIGURATION</h1>
          <p className="text-muted-foreground">Adjust detection sensitivity and prevention protocols.</p>
        </div>

        <div className="grid gap-6">
          {/* Detection Thresholds */}
          <Card className="bg-card border-border">
            <CardHeader>
              <div className="flex items-center gap-2">
                 <Shield className="w-5 h-5 text-primary" />
                 <CardTitle>Detection Sensitivity</CardTitle>
              </div>
              <CardDescription>Configure neural network aggression levels.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label>Risk Score Threshold</Label>
                  <span className="font-mono text-primary font-bold">75%</span>
                </div>
                <Slider defaultValue={[75]} max={100} step={1} className="py-2" />
                <p className="text-xs text-muted-foreground">Any scan with a risk score above this value will be flagged as a threat.</p>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Deep Scan Mode</Label>
                  <p className="text-sm text-muted-foreground">Perform bit-level analysis (Slower)</p>
                </div>
                <Switch defaultChecked />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base">Heuristic Analysis</Label>
                  <p className="text-sm text-muted-foreground">Detect unknown steganography patterns</p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card className="bg-card border-border">
            <CardHeader>
              <div className="flex items-center gap-2">
                 <Bell className="w-5 h-5 text-accent" />
                 <CardTitle>Alerts & Notifications</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base">Email Alerts on High Threat</Label>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-base">Real-time Dashboard Push</Label>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>

          {/* Database */}
          <Card className="bg-card border-border">
             <CardHeader>
              <div className="flex items-center gap-2">
                 <Database className="w-5 h-5 text-muted-foreground" />
                 <CardTitle>Data Retention</CardTitle>
              </div>
             </CardHeader>
             <CardContent className="space-y-4">
               <div className="flex items-center justify-between">
                 <div className="space-y-0.5">
                   <Label className="text-base">Auto-Delete Clean Scans</Label>
                   <p className="text-sm text-muted-foreground">Remove non-threat files after 24 hours</p>
                 </div>
                 <Switch defaultChecked />
               </div>
               
               <div className="pt-4 border-t border-border">
                 <Button variant="destructive" className="w-full sm:w-auto">
                   Clear All History
                 </Button>
               </div>
             </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
