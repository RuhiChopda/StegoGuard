import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import multer from "multer";
import { z } from "zod";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

import fs from "fs";
import path from "path";
import { promisify } from "util";

const writeFile = promisify(fs.writeFile);

// === SIMULATED DEEP LEARNING ANALYSIS ===
function analyzeImageSimulation(file: Express.Multer.File) {
  const randomFactor = Math.random(); 
  const isStego = randomFactor > 0.7;

  let riskScore: number;
  let verdict: string;
  let riskLevel: string;
  let isBlocked: boolean;
  
  if (isStego) {
    verdict = "stego";
    riskScore = 75 + Math.floor(Math.random() * 24);
    riskLevel = riskScore > 90 ? "critical" : "high";
    isBlocked = true;
  } else {
    verdict = "clean";
    riskScore = Math.floor(Math.random() * 20);
    riskLevel = "low";
    isBlocked = false;
  }

  const confidence = 85 + Math.floor(Math.random() * 14);

  // Detect file type
  let fileType = "image";
  if (file.mimetype.includes("video")) fileType = "video";
  else if (file.mimetype.includes("audio")) fileType = "audio";
  else if (file.mimetype.includes("pdf")) fileType = "pdf";

  const heatmap = fileType === "image" ? Array(8).fill(0).map(() => 
    Array(8).fill(0).map(() => isStego ? Math.random() * 0.8 + 0.2 : Math.random() * 0.3)
  ) : undefined;

  return {
    verdict,
    riskScore,
    riskLevel,
    confidence,
    isBlocked,
    fileType,
    metadata: {
      dimensions: fileType === "image" ? "1024x1024" : undefined,
      channels: fileType === "image" ? 3 : undefined,
      entropy: isStego ? 7.85 : 4.2,
      duration: (fileType === "video" || fileType === "audio") ? 120 : undefined,
      pages: fileType === "pdf" ? 5 : undefined,
      heatmap: heatmap
    }
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === UPLOAD & ANALYSIS ENDPOINT ===
  app.post(api.scans.upload.path, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const uploadDir = path.join(process.cwd(), "client", "public", "uploads");
      const filename = `${Date.now()}-${req.file.originalname}`;
      const filepath = path.join(uploadDir, filename);
      
      await writeFile(filepath, req.file.buffer);

      const analysis = analyzeImageSimulation(req.file);
      
      const scanData = {
        filename: req.file.originalname,
        fileUrl: `/uploads/${filename}`,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        fileType: analysis.fileType,
        verdict: analysis.verdict,
        riskLevel: analysis.riskLevel,
        riskScore: analysis.riskScore,
        confidence: analysis.confidence,
        analysisMethod: "Deep-Multimodal-Ensemble-v3",
        metadata: analysis.metadata,
        isBlocked: analysis.isBlocked
      };

      const newScan = await storage.createScan(scanData);
      res.status(201).json(newScan);
    } catch (err) {
      console.error("Upload error:", err);
      res.status(500).json({ message: "Internal analysis error" });
    }
  });

  // === LIST SCANS ===
  app.get(api.scans.list.path, async (req, res) => {
    const scans = await storage.getScans();
    res.json(scans);
  });

  // === GET SCAN ===
  app.get(api.scans.get.path, async (req, res) => {
    const scan = await storage.getScan(Number(req.params.id));
    if (!scan) {
      return res.status(404).json({ message: "Scan not found" });
    }
    res.json(scan);
  });

  // === STATS ===
  app.get(api.scans.stats.path, async (req, res) => {
    const stats = await storage.getSystemStats();
    res.json(stats);
  });

  return httpServer;
}
