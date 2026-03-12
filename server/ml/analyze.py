import sys
import json
import os
import math
import warnings
warnings.filterwarnings("ignore")

def calculate_entropy(data):
    """Shannon entropy of a byte sequence."""
    if not data:
        return 0.0
    freq = {}
    for byte in data:
        freq[byte] = freq.get(byte, 0) + 1
    total = len(data)
    entropy = 0.0
    for count in freq.values():
        p = count / total
        entropy -= p * math.log2(p)
    return entropy / 8.0  # Normalize 0-1 (max is 8 bits)

def analyze_image(file_path):
    """Real forensic analysis using Pillow."""
    from PIL import Image
    import struct

    img = Image.open(file_path)
    original_mode = img.mode

    # Convert to RGB for consistent channel analysis
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    elif img.mode == "RGBA":
        img = img.convert("RGB")

    try:
        pixels = list(img.getdata())
    except Exception:
        pixels = [(r, g, b) for r, g, b in zip(*[iter(img.tobytes())] * 3)]
    width, height = img.size
    total_pixels = width * height

    # === EXIF metadata presence (stego carrier indicator) ===
    has_exif = False
    exif_data = None
    try:
        exif_data = img.info.get("exif", None)
        has_exif = exif_data is not None and len(exif_data) > 50
    except Exception:
        pass

    # === LSB Analysis: Extract LSBs of each channel ===
    lsb_r, lsb_g, lsb_b = [], [], []
    for px in pixels:
        lsb_r.append(px[0] & 1)
        lsb_g.append(px[1] & 1)
        lsb_b.append(px[2] & 1)

    # LSB entropy: high entropy = random = possible stego payload
    lsb_entropy_r = sum(lsb_r) / total_pixels  # fraction of 1s in R channel LSBs
    lsb_entropy_g = sum(lsb_g) / total_pixels
    lsb_entropy_b = sum(lsb_b) / total_pixels

    # A truly random LSB plane (stego) has ~0.5 fraction of 1s.
    # Natural images are biased away from 0.5.
    # Measure deviation from 0.5 for each channel (smaller = more suspicious)
    lsb_deviation = (abs(lsb_entropy_r - 0.5) + abs(lsb_entropy_g - 0.5) + abs(lsb_entropy_b - 0.5)) / 3.0

    # === Bit-plane variance: measure variation in upper vs lower bits ===
    upper_bit_vals = [(px[0] & 0xFE) for px in pixels]
    lower_bit_vals = [px[0] & 1 for px in pixels]

    # Variance of LSB values (should be ~0.25 for random, lower for natural)
    lsb_mean = sum(lower_bit_vals) / len(lower_bit_vals)
    lsb_variance = sum((v - lsb_mean) ** 2 for v in lower_bit_vals) / len(lower_bit_vals)

    # === Full-file entropy ===
    with open(file_path, 'rb') as f:
        raw_bytes = f.read()
    file_entropy = calculate_entropy(raw_bytes)

    # === File size heuristic ===
    file_size = os.path.getsize(file_path)
    ext = os.path.splitext(file_path)[1].lower()

    # === Scoring model ===
    # lsb_deviation: 0 = fully random LSBs (very suspicious), 0.5 = fully biased (natural)
    # Score increases when LSBs look random (close to 0.5)
    lsb_suspicion = max(0.0, 1.0 - (lsb_deviation * 4))  # 0-1

    # High file entropy is suspicious for image formats (compressed images should have high entropy,
    # but steganography inflates it further in specific frequency bands)
    entropy_suspicion = max(0.0, (file_entropy - 0.85) / 0.15)  # 0-1, triggers above 85%

    # EXIF bonus: stego tools often embed in EXIF
    exif_bonus = 0.15 if has_exif else 0.0

    # Combined risk score
    raw_risk = (lsb_suspicion * 0.55) + (entropy_suspicion * 0.30) + exif_bonus
    risk_score = int(min(99, max(1, raw_risk * 100)))

    verdict = "stego" if risk_score > 55 else "clean"
    confidence = min(99, 70 + int(abs(risk_score - 55) * 0.6))

    return {
        "verdict": verdict,
        "riskScore": risk_score,
        "confidence": confidence,
        "riskLevel": "critical" if risk_score > 80 else ("high" if risk_score > 60 else ("medium" if risk_score > 35 else "low")),
        "analysisMethod": "Py-LSB-Forensics-v2",
        "metadata": {
            "entropy": round(file_entropy, 4),
            "bitPlaneVariance": round(lsb_variance, 4),
            "lsbDeviation": round(lsb_deviation, 4),
            "lsbSuspicion": round(lsb_suspicion, 4),
            "hasExif": has_exif,
            "imageDimensions": f"{width}x{height}",
            "totalPixels": total_pixels,
            "originalMode": original_mode,
            "fileSize": file_size,
            "extension": ext
        }
    }

def analyze_non_image(file_path):
    """Entropy-based analysis for non-image files."""
    with open(file_path, 'rb') as f:
        raw = f.read()

    file_entropy = calculate_entropy(raw)
    file_size = os.path.getsize(file_path)
    ext = os.path.splitext(file_path)[1].lower()

    # For audio/video/PDF: compressed formats naturally have high entropy
    # Stego in these files often adds anomalous entropy spikes in chunks
    # Simple heuristic: compare per-chunk entropy variance
    chunk_size = max(1024, len(raw) // 16)
    chunks = [raw[i:i+chunk_size] for i in range(0, len(raw), chunk_size) if raw[i:i+chunk_size]]
    chunk_entropies = [calculate_entropy(chunk) for chunk in chunks]

    if len(chunk_entropies) > 1:
        mean_ce = sum(chunk_entropies) / len(chunk_entropies)
        chunk_variance = sum((e - mean_ce) ** 2 for e in chunk_entropies) / len(chunk_entropies)
    else:
        chunk_variance = 0.0

    # Higher inter-chunk variance = suspicious irregularity
    risk_from_variance = min(1.0, chunk_variance * 40)
    risk_from_entropy = max(0, (file_entropy - 0.9) / 0.1)
    raw_risk = risk_from_variance * 0.6 + risk_from_entropy * 0.4
    risk_score = int(min(99, max(1, raw_risk * 100)))

    verdict = "stego" if risk_score > 55 else "clean"
    confidence = min(99, 70 + int(abs(risk_score - 55) * 0.6))

    return {
        "verdict": verdict,
        "riskScore": risk_score,
        "confidence": confidence,
        "riskLevel": "critical" if risk_score > 80 else ("high" if risk_score > 60 else ("medium" if risk_score > 35 else "low")),
        "analysisMethod": "Py-Entropy-Forensics-v2",
        "metadata": {
            "entropy": round(file_entropy, 4),
            "bitPlaneVariance": round(chunk_variance, 4),
            "chunkCount": len(chunk_entropies),
            "fileSize": file_size,
            "extension": ext
        }
    }

def analyze_file(file_path):
    ext = os.path.splitext(file_path)[1].lower()
    image_exts = {'.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tiff', '.webp'}

    if ext in image_exts:
        try:
            return analyze_image(file_path)
        except Exception as e:
            # Fall back to entropy analysis if Pillow fails
            result = analyze_non_image(file_path)
            result["analysisMethod"] += " (image-fallback)"
            return result
    else:
        return analyze_non_image(file_path)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided"}))
        sys.exit(1)

    file_path = sys.argv[1]
    try:
        print(json.dumps(analyze_file(file_path)))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
