import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===
export const scans = pgTable("scans", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  fileUrl: text("file_url").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull(),
  fileType: text("file_type").notNull().default("image"), // 'image', 'video', 'audio', 'pdf'
  
  // Analysis Results
  verdict: text("verdict").notNull(), // 'clean', 'stego'
  riskLevel: text("risk_level").notNull(), // 'low', 'medium', 'high', 'critical'
  riskScore: integer("risk_score").notNull(), // 0-100
  confidence: integer("confidence").notNull(), // 0-100
  
  // Technical Details
  analysisMethod: text("analysis_method").default("Hybrid-Ensemble"), 
  metadata: jsonb("metadata").$type<{
    dimensions?: string;
    channels?: number;
    entropy?: number;
    avgPixelIntensity?: number;
    duration?: number;
    pages?: number;
    bitrate?: number;
    heatmap?: number[][];
  }>(),
  
  // Prevention
  isBlocked: boolean("is_blocked").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// === SCHEMAS ===
export const insertScanSchema = createInsertSchema(scans).omit({ 
  id: true, 
  createdAt: true 
});

// === EXPLICIT TYPES ===
export type Scan = typeof scans.$inferSelect;
export type InsertScan = z.infer<typeof insertScanSchema>;

export type ScanResponse = Scan;

// Stats for dashboard
export interface SystemStats {
  totalScans: number;
  blockedThreats: number;
  avgRiskScore: number;
  recentAlerts: number;
}
