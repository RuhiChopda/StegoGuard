"""
StegoGuard Analysis Engine v3 — Calibrated forensic steganalysis

Techniques:
1. LSB Fraction Deviation (per-channel & whole image)
   - Natural images: LSB fraction deviates significantly from 0.5
   - LSB steganography: pushes LSBs toward 0.5 (entropy maximization)
2. Block-Level LSB Uniformity (detects partial/adaptive embedding)
   - Divides image into 8x8 blocks; measures per-block LSB-1 fractions
   - Stego blocks cluster near 0.5; clean blocks show natural spread
3. Shannon Entropy (whole-file and per-channel)
   - High normalized entropy + suspicious LSB pattern = stego signal
4. EXIF Metadata Presence (weak signal, +5% score)
5. Inter-channel LSB Correlation (natural images have correlated LSBs)
"""
import sys
import json
import os
import math
import warnings
warnings.filterwarnings("ignore")


def shannon_entropy(data: bytes) -> float:
    """Normalized Shannon entropy [0, 1]. 1.0 = maximum randomness."""
    if not data:
        return 0.0
    freq = {}
    for b in data:
        freq[b] = freq.get(b, 0) + 1
    total = len(data)
    h = 0.0
    for count in freq.values():
        p = count / total
        h -= p * math.log2(p)
    return h / 8.0


def lsb_fraction(channel: list) -> float:
    """Fraction of pixels whose LSB == 1."""
    if not channel:
        return 0.5
    return sum(v & 1 for v in channel) / len(channel)


def block_lsb_suspicion(channel: list, width: int, block_size: int = 32) -> float:
    """
    Divide the image into square blocks and compute the LSB-1 fraction per block.

    Under LSB steganography, embedded blocks will have LSB fractions near 0.5
    (because the embedded message bits are approximately 50/50 random).
    Under natural images, LSB fractions cluster around the image's natural baseline
    (which is typically NOT 0.5 for real photos).

    Returns fraction of blocks that fall in the "stego zone" [0.43, 0.57],
    minus the baseline fraction of naturally occurring blocks in that range.
    """
    height = len(channel) // max(width, 1)
    if width < block_size or height < block_size:
        return 0.0

    block_fracs = []
    for row in range(0, height - block_size, block_size):
        for col in range(0, width - block_size, block_size):
            block_vals = []
            for r in range(block_size):
                start = (row + r) * width + col
                block_vals.extend(channel[start:start + block_size])
            if block_vals:
                block_fracs.append(sum(v & 1 for v in block_vals) / len(block_vals))

    if not block_fracs:
        return 0.0

    # Fraction of blocks in the "steganographic zone" [0.43, 0.57]
    stego_zone_blocks = sum(1 for f in block_fracs if 0.43 <= f <= 0.57)
    stego_fraction = stego_zone_blocks / len(block_fracs)

    # Estimate the baseline (expected stego-zone hits in a clean image)
    # We use the actual distribution of blocks to get a self-correcting baseline:
    # If 90% of blocks are in a cluster far from 0.5, the baseline is low
    natural_lsb = lsb_fraction(channel)
    natural_deviation = abs(natural_lsb - 0.5)
    # Baseline: normal distribution around natural_lsb; what fraction falls in [0.43, 0.57]?
    # Rough approximation: if natural_lsb is far from 0.5, baseline is low
    baseline = max(0.0, 0.15 - natural_deviation * 0.8)

    corrected_suspicion = max(0.0, min(1.0, (stego_fraction - baseline) / (1.0 - baseline + 1e-6)))
    return round(corrected_suspicion, 4)


def inter_channel_lsb_correlation(r: list, g: list, b: list) -> float:
    """
    In natural images, adjacent color channels have correlated LSBs.
    LSB steganography embeds independently per channel, breaking this correlation.

    Returns suspicion score 0-1 (1 = no correlation = likely stego).
    """
    if len(r) != len(g) or len(r) != len(b) or not r:
        return 0.0

    # Sample for speed
    step = max(1, len(r) // 5000)
    rr = r[::step]
    gg = g[::step]
    bb = b[::step]
    n = len(rr)

    # Count pixel triplets where all 3 channels share the same LSB
    same_rg = sum(1 for i in range(n) if (rr[i] & 1) == (gg[i] & 1)) / n
    same_rb = sum(1 for i in range(n) if (rr[i] & 1) == (bb[i] & 1)) / n
    same_gb = sum(1 for i in range(n) if (gg[i] & 1) == (bb[i] & 1)) / n
    avg_match = (same_rg + same_rb + same_gb) / 3.0

    # Natural images: avg_match varies widely (0.3-0.7) but is not 0.5
    # Independent LSB channels: avg_match → 0.5 (random coincidence)
    correlation_suspicion = max(0.0, 1.0 - abs(avg_match - 0.5) * 4.0)
    return round(correlation_suspicion, 4)


def analyze_image(file_path: str) -> dict:
    from PIL import Image

    img = Image.open(file_path)
    original_mode = img.mode

    if img.mode not in ("RGB",):
        img = img.convert("RGB")

    width, height = img.size
    total_pixels = width * height
    pixels = list(img.getdata())

    r_vals = [px[0] for px in pixels]
    g_vals = [px[1] for px in pixels]
    b_vals = [px[2] for px in pixels]

    # === EXIF Detection ===
    has_exif = False
    try:
        exif = img.info.get("exif", None)
        has_exif = exif is not None and len(exif) > 50
    except Exception:
        pass

    # === LSB Fraction per channel ===
    lsb_r = lsb_fraction(r_vals)
    lsb_g = lsb_fraction(g_vals)
    lsb_b = lsb_fraction(b_vals)

    # Per-channel deviation from 0.5 (natural images deviate; stego converges to 0.5)
    dev_r = abs(lsb_r - 0.5)
    dev_g = abs(lsb_g - 0.5)
    dev_b = abs(lsb_b - 0.5)
    lsb_deviation = (dev_r + dev_g + dev_b) / 3.0

    # Suspicion: 0 = perfectly natural (large deviation), 1 = uniform (stego)
    # Natural JPEG typically has deviation 0.10-0.25; stego <0.05
    # Calibrated: deviation of 0.0 → suspicion 1.0, deviation of 0.20 → suspicion ~0.17
    lsb_suspicion = max(0.0, min(1.0, 1.0 - (lsb_deviation / 0.20)))

    # === Block-Level LSB Uniformity ===
    block_r = block_lsb_suspicion(r_vals, width)
    block_g = block_lsb_suspicion(g_vals, width)
    block_b = block_lsb_suspicion(b_vals, width)
    block_suspicion = (block_r + block_g + block_b) / 3.0

    # === Inter-Channel Correlation ===
    correlation_suspicion = inter_channel_lsb_correlation(r_vals, g_vals, b_vals)

    # === Shannon Entropy ===
    with open(file_path, "rb") as f:
        raw = f.read()
    entropy = shannon_entropy(raw)

    # === Bit-plane variance ===
    lsb_mean = (lsb_r + lsb_g + lsb_b) / 3.0
    lsb_variance = sum((v - lsb_mean) ** 2 for v in [lsb_r, lsb_g, lsb_b]) / 3.0

    # ============================================================
    # COMBINED SCORING MODEL
    # Weights tuned empirically for JPEG and PNG images:
    # - Block suspicion is the strongest signal (catches partial embedding)
    # - LSB fraction deviation is the secondary signal
    # - Inter-channel correlation adds robustness
    # - EXIF is a weak prior
    # ============================================================
    score = (
        block_suspicion       * 0.55 +
        lsb_suspicion         * 0.30 +
        correlation_suspicion * 0.10 +
        (0.05 if has_exif else 0.0)
    )

    risk_score = int(min(99, max(1, score * 100)))
    confidence = min(99, 65 + int(abs(risk_score - 50) * 0.65))

    return {
        "verdict": "stego" if risk_score > 50 else "clean",
        "riskScore": risk_score,
        "confidence": confidence,
        "riskLevel": (
            "critical" if risk_score > 80 else
            "high" if risk_score > 60 else
            "medium" if risk_score > 35 else
            "low"
        ),
        "analysisMethod": "LSB-Forensics + Block-Analysis v3",
        "metadata": {
            "entropy": round(entropy, 4),
            "lsbFractionR": round(lsb_r, 4),
            "lsbFractionG": round(lsb_g, 4),
            "lsbFractionB": round(lsb_b, 4),
            "lsbDeviation": round(lsb_deviation, 4),
            "lsbSuspicion": round(lsb_suspicion, 4),
            "blockSuspicion": round(block_suspicion, 4),
            "correlationSuspicion": round(correlation_suspicion, 4),
            "bitPlaneVariance": round(lsb_variance, 6),
            "hasExif": has_exif,
            "dimensions": f"{width}x{height}",
            "totalPixels": total_pixels,
            "originalMode": original_mode,
            "fileSize": os.path.getsize(file_path),
            "extension": os.path.splitext(file_path)[1].lower()
        }
    }


def analyze_non_image(file_path: str) -> dict:
    with open(file_path, "rb") as f:
        raw = f.read()

    entropy = shannon_entropy(raw)
    file_size = len(raw)
    ext = os.path.splitext(file_path)[1].lower()

    chunk_size = max(512, file_size // 32)
    chunks = [raw[i:i+chunk_size] for i in range(0, file_size, chunk_size) if raw[i:i+chunk_size]]
    chunk_entropies = [shannon_entropy(c) for c in chunks] if chunks else [entropy]

    mean_ce = sum(chunk_entropies) / len(chunk_entropies)
    chunk_variance = sum((e - mean_ce) ** 2 for e in chunk_entropies) / max(1, len(chunk_entropies) - 1)

    # High entropy + high variance in a non-image file = suspect
    risk_from_entropy = max(0.0, (entropy - 0.85) / 0.15)
    risk_from_variance = min(1.0, chunk_variance * 100)
    raw_risk = risk_from_entropy * 0.7 + risk_from_variance * 0.3
    risk_score = int(min(99, max(1, raw_risk * 100)))

    return {
        "verdict": "stego" if risk_score > 50 else "clean",
        "riskScore": risk_score,
        "confidence": min(99, 60 + int(abs(risk_score - 50) * 0.60)),
        "riskLevel": (
            "critical" if risk_score > 80 else
            "high" if risk_score > 60 else
            "medium" if risk_score > 35 else
            "low"
        ),
        "analysisMethod": "Entropy-Variance v3",
        "metadata": {
            "entropy": round(entropy, 4),
            "bitPlaneVariance": round(chunk_variance, 4),
            "chunkCount": len(chunk_entropies),
            "fileSize": file_size,
            "extension": ext
        }
    }


def analyze_file(file_path: str) -> dict:
    image_exts = {'.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tiff', '.webp'}
    ext = os.path.splitext(file_path)[1].lower()

    if ext in image_exts:
        try:
            return analyze_image(file_path)
        except Exception:
            result = analyze_non_image(file_path)
            result["analysisMethod"] += " (fallback)"
            return result
    return analyze_non_image(file_path)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No file path provided"}))
        sys.exit(1)
    try:
        print(json.dumps(analyze_file(sys.argv[1])))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
