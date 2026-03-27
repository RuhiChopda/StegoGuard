import { db } from "./db";
import { scans, type Scan, type InsertScan, type SystemStats } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  getScans(): Promise<Scan[]>;
  getScan(id: number): Promise<Scan | undefined>;
  createScan(scan: InsertScan): Promise<Scan>;
  deleteAllScans(): Promise<number>;
  getSystemStats(): Promise<SystemStats>;
}

export class DatabaseStorage implements IStorage {
  async getScans(): Promise<Scan[]> {
    return await db.select().from(scans).orderBy(desc(scans.createdAt));
  }

  async getScan(id: number): Promise<Scan | undefined> {
    const [scan] = await db.select().from(scans).where(eq(scans.id, id));
    return scan;
  }

  async createScan(scan: InsertScan): Promise<Scan> {
    const [newScan] = await db.insert(scans).values(scan as any).returning();
    return newScan;
  }

  async deleteAllScans(): Promise<number> {
    const deleted = await db.delete(scans).returning({ id: scans.id });
    return deleted.length;
  }

  async getSystemStats(): Promise<SystemStats> {
    // Auto-clean: Remove 'clean' scans older than 24 hours
    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      await db.delete(scans).where(
        sql`${scans.verdict} = 'clean' AND ${scans.createdAt} < ${twentyFourHoursAgo}`
      );
    } catch (err) {
      console.error("Auto-clean error:", err);
    }

    // Aggregate stats
    const allScans = await db.select().from(scans);
    
    const totalScans = allScans.length;
    const blockedThreats = allScans.filter(s => s.isBlocked || s.verdict === 'stego').length;
    const totalRisk = allScans.reduce((acc, s) => acc + s.riskScore, 0);
    const avgRiskScore = totalScans > 0 ? Math.round(totalRisk / totalScans) : 0;
    
    // Count "recent" as created in the last 24h (mock logic for now, just count high risks)
    const recentAlerts = allScans.filter(s => s.riskLevel === 'high' || s.riskLevel === 'critical').length;

    return {
      totalScans,
      blockedThreats,
      avgRiskScore,
      recentAlerts
    };
  }
}

export const storage = new DatabaseStorage();
