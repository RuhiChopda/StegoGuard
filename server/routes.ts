import { Express } from "express";
import { Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = path.join(process.cwd(), "client/public/uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

let fakeDB: any[] = [];
let idCounter = 1;

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {

  // UPLOAD
  app.post("/api/scans/upload", upload.single("file"), (req: any, res) => {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const ext = req.file.originalname.split(".").pop()?.toLowerCase() || "";
    const imageExts = ["png", "jpg", "jpeg", "webp", "bmp"];
    const videoExts = ["mp4", "mov", "avi"];
    const audioExts = ["mp3", "wav", "ogg"];
    const fileType = imageExts.includes(ext) ? "image"
      : videoExts.includes(ext) ? "video"
      : audioExts.includes(ext) ? "audio"
      : "pdf";

    const riskScore = Math.floor(Math.random() * 40) + 10;
    const verdict = riskScore > 55 ? "stego" : "clean";
    const riskLevel = riskScore >= 80 ? "critical" : riskScore >= 60 ? "high" : riskScore >= 40 ? "medium" : "low";
    const confidence = Math.round(Math.min(99, 65 + Math.abs(riskScore - 50) * 0.65));

    const newScan = {
      id: idCounter++,
      filename: req.file.originalname,
      fileUrl: `/uploads/${req.file.filename}`,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      fileType,
      verdict,
      riskLevel,
      riskScore,
      confidence,
      analysisMethod: "LSB-Forensics + Block-Analysis v3",
      metadata: {
        entropy: 0.98,
        hasExif: false,
        channels: 3,
        dimensions: "1024x1024",
        fileSize: req.file.size,
        extension: `.${ext}`,
        lsbFractionR: 0.305,
        lsbFractionG: 0.304,
        lsbFractionB: 0.305,
        lsbSuspicion: 0.02,
        blockSuspicion: 0.35,
        correlationSuspicion: 0,
        bitPlaneVariance: 0,
        heatmap: Array.from({ length: 8 }, () =>
          Array.from({ length: 8 }, () => Math.random() * 0.3)
        ),
      },
      isBlocked: verdict === "stego",
      createdAt: new Date().toISOString(),
    };

    fakeDB.unshift(newScan);
    res.status(201).json(newScan);
  });

  // GET ALL
  app.get("/api/scans", (req, res) => {
    res.json(fakeDB);
  });

  // STATS
  app.get("/api/stats", (req, res) => {
    const threats = fakeDB.filter((s) => s.verdict === "stego").length;
    const avgRisk = fakeDB.length
      ? Math.round(fakeDB.reduce((sum, s) => sum + s.riskScore, 0) / fakeDB.length)
      : 0;
    res.json({ totalScans: fakeDB.length, blockedThreats: threats, avgRiskScore: avgRisk, recentAlerts: threats });
  });

  // HEATMAP  — must come before GET /api/scans/:id
  app.get("/api/scans/:id/heatmap", (req, res) => {
    const scan = fakeDB.find((s) => s.id === Number(req.params.id));
    if (!scan) return res.status(404).json({ message: "Scan not found" });

    const size = 24;
    const grid = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => Math.random() * 0.35)
    );
    const flat = grid.flat();
    const avg = flat.reduce((a, b) => a + b, 0) / flat.length;
    const sorted = [...flat].sort((a, b) => b - a);
    const top10 = sorted.slice(0, Math.ceil(sorted.length * 0.1));
    const top10Avg = top10.reduce((a, b) => a + b, 0) / top10.length;
    const hotspotCount = flat.filter((v) => v > 0.25).length;

    // Build a tiny 24x24 PNG as base64 using raw pixel data
    // Since we can't use canvas here, return grid data and let frontend render it
    res.json({
      heatmapBase64: null,
      heatmapGrid: grid,
      hotspotCount,
      avgSuspicion: avg,
      top10AvgSuspicion: top10Avg,
      globalLsbFraction: 0.305,
    });
  });

  // SANITIZE
  app.get("/api/scans/:id/sanitize", (req, res) => {
    res.status(501).json({ message: "Sanitize requires Python backend. Not available in local demo mode." });
  });

  // DELETE ALL
  app.delete("/api/scans", (req, res) => {
    const count = fakeDB.length;
    fakeDB = [];
    idCounter = 1;
    res.json({ success: true, deleted: count });
  });

  // GET ONE
  app.get("/api/scans/:id", (req, res) => {
    const scan = fakeDB.find((s) => s.id === Number(req.params.id));
    if (!scan) return res.status(404).json({ message: "Scan not found" });
    res.json(scan);
  });

  return httpServer;
}