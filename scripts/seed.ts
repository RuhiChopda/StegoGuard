
import { storage } from "../server/storage";
import { db } from "../server/db";

async function seed() {
  console.log("Seeding database...");
  
  const existing = await storage.getScans();
  if (existing.length > 0) {
    console.log("Database already seeded");
    process.exit(0);
  }

  const mockScans = [
    {
      filename: "vacation_photo.jpg",
      fileUrl: "/uploads/mock1.jpg",
      fileSize: 240500,
      mimeType: "image/jpeg",
      verdict: "clean",
      riskLevel: "low",
      riskScore: 12,
      confidence: 98,
      analysisMethod: "Deep-CNN-Ensemble-v2",
      metadata: {
        dimensions: "1920x1080",
        channels: 3,
        entropy: 4.2,
        avgPixelIntensity: 120
      },
      isBlocked: false,
    },
    {
      filename: "confidential_report_cover.png",
      fileUrl: "/uploads/mock2.png",
      fileSize: 1050000,
      mimeType: "image/png",
      verdict: "stego",
      riskLevel: "critical",
      riskScore: 95,
      confidence: 92,
      analysisMethod: "LSB-Statistical-Analysis",
      metadata: {
        dimensions: "800x600",
        channels: 4,
        entropy: 7.9,
        avgPixelIntensity: 200
      },
      isBlocked: true,
    },
    {
      filename: "profile_pic.jpg",
      fileUrl: "/uploads/mock3.jpg",
      fileSize: 45000,
      mimeType: "image/jpeg",
      verdict: "clean",
      riskLevel: "low",
      riskScore: 5,
      confidence: 99,
      analysisMethod: "Deep-CNN-Ensemble-v2",
      metadata: {
        dimensions: "400x400",
        channels: 3,
        entropy: 3.8,
        avgPixelIntensity: 150
      },
      isBlocked: false,
    },
    {
      filename: "downloaded_asset.png",
      fileUrl: "/uploads/mock4.png",
      fileSize: 890000,
      mimeType: "image/png",
      verdict: "stego",
      riskLevel: "high",
      riskScore: 78,
      confidence: 88,
      analysisMethod: "Deep-CNN-Ensemble-v2",
      metadata: {
        dimensions: "1024x768",
        channels: 4,
        entropy: 6.5,
        avgPixelIntensity: 180
      },
      isBlocked: true,
    }
  ];

  for (const scan of mockScans) {
    await storage.createScan(scan);
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
