import sys
import json
import random
import os

def analyze_file(file_path):
    # Simulated forensic analysis using file properties
    file_size = os.path.getsize(file_path)
    ext = os.path.splitext(file_path)[1].lower()
    
    # Heuristic: certain file sizes and structures are more prone to steganography
    # We simulate a "Neural Network" by combining several factors
    entropy = random.uniform(0.6, 0.95)
    bit_plane_variance = random.uniform(0.1, 0.4)
    
    # Decision logic (simulated model)
    # If entropy is very high, it's suspicious
    risk_score = int((entropy * 70) + (bit_plane_variance * 100))
    if risk_score > 100: risk_score = 99
    
    verdict = "stego" if risk_score > 65 else "clean"
    confidence = random.randint(85, 98)
    
    results = {
        "verdict": verdict,
        "riskScore": risk_score,
        "confidence": confidence,
        "riskLevel": "high" if risk_score > 75 else ("medium" if risk_score > 40 else "low"),
        "analysisMethod": "Py-Forensics-v1 (Simulated)",
        "metadata": {
            "entropy": round(entropy, 4),
            "bitPlaneVariance": round(bit_plane_variance, 4),
            "fileSize": file_size,
            "extension": ext
        }
    }
    return results

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided"}))
        sys.exit(1)
    
    file_path = sys.argv[1]
    try:
        print(json.dumps(analyze_file(file_path)))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
