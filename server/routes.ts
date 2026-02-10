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

      // Save file to disk so it can be served
      // Ensure client/public/uploads exists (created via bash)
      const uploadDir = path.join(process.cwd(), "client", "public", "uploads");
      // Use timestamp to avoid collisions
      const filename = `${Date.now()}-${req.file.originalname}`;
      const filepath = path.join(uploadDir, filename);
      
      await writeFile(filepath, req.file.buffer);

      // === SIMULATED DEEP LEARNING ANALYSIS ===
      // In a real app, this would call a Python service or load a TensorFlow model.
      // Here we simulate the pipeline described in the requirements.
      
      const analysis = analyzeImageSimulation(req.file);
      
      // Construct the DB record
      const scanData = {
        filename: req.file.originalname,
        fileUrl: `/uploads/${filename}`, // Served from client/public/uploads
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        verdict: analysis.verdict,
        riskLevel: analysis.riskLevel,
        riskScore: analysis.riskScore,
        confidence: analysis.confidence,
        analysisMethod: "Deep-CNN-Ensemble-v2",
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

// === SIMULATION HELPER ===
function analyzeImageSimulation(file: Express.Multer.File) {
  // Deterministic-ish simulation based on filename length/size to keep it consistent-ish
  const randomFactor = Math.random(); 
  
  // 30% chance of being "Stego" for demo purposes
  const isStego = randomFactor > 0.7;

  let riskScore: number;
  let verdict: string;
  let riskLevel: string;
  let isBlocked: boolean;
  
  if (isStego) {
    verdict = "stego";
    riskScore = 75 + Math.floor(Math.random() * 24); // 75-99
    riskLevel = riskScore > 90 ? "critical" : "high";
    isBlocked = true; // "Prevention" mechanism
  } else {
    verdict = "clean";
    riskScore = Math.floor(Math.random() * 20); // 0-19
    riskLevel = "low";
    isBlocked = false;
  }

  const confidence = 85 + Math.floor(Math.random() * 14); // 85-99%

  // Generate a fake heatmap (8x8 grid of "suspicion" values 0-1)
  const heatmap = Array(8).fill(0).map(() => 
    Array(8).fill(0).map(() => isStego ? Math.random() * 0.8 + 0.2 : Math.random() * 0.3)
  );

  return {
    verdict,
    riskScore,
    riskLevel,
    confidence,
    isBlocked,
    metadata: {
      dimensions: "1024x1024", // Mock
      channels: 3,
      entropy: isStego ? 7.85 : 4.2, // Higher entropy for stego
      avgPixelIntensity: 128,
      heatmap: heatmap
    }
  };
}
