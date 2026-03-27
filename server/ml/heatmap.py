"""
StegoGuard Heatmap Engine v3

Generates a forensically accurate LSB anomaly heatmap by:
1. Dividing the image into a fine grid of cells
2. Computing baseline-corrected per-cell LSB suspicion
   (same algorithm as analyze.py v3 — deviation is measured relative to
   the image's own natural LSB baseline, not a fixed 0.5 target)
3. Rendering a smooth thermal-gradient heatmap PNG (RGBA) for overlay
4. Applying Gaussian blur for a clean, professional look

Colormap: blue (natural) → cyan → yellow → red (suspicious)
"""
import sys
import json
import base64
import io
import math
import warnings
warnings.filterwarnings("ignore")


def _thermal_color(t: float) -> tuple:
    """
    Map t in [0, 1] to an RGBA thermal color.
    0.0 = blue (clean), 0.5 = yellow (moderate), 1.0 = red (suspicious)
    Alpha scales with suspicion for natural overlay blending.
    """
    t = max(0.0, min(1.0, t))

    if t < 0.25:
        s = t / 0.25
        r, g, b = int(0 * (1 - s) + 0 * s), int(0 * (1 - s) + 200 * s), int(200 * (1 - s) + 255 * s)
    elif t < 0.5:
        s = (t - 0.25) / 0.25
        r, g, b = int(0 * (1 - s) + 0 * s), int(200 * (1 - s) + 255 * s), int(255 * (1 - s) + 0 * s)
    elif t < 0.75:
        s = (t - 0.5) / 0.25
        r, g, b = int(0 * (1 - s) + 255 * s), int(255 * (1 - s) + 255 * s), int(0)
    else:
        s = (t - 0.75) / 0.25
        r, g, b = 255, int(255 * (1 - s) + 0 * s), 0

    # Alpha: low suspicion is semi-transparent, high is opaque
    a = int(40 + t * 200)
    return (r, g, b, a)


def _gaussian_blur_grid(grid: list, sigma: float = 1.2) -> list:
    """Apply a simple Gaussian blur to a 2D float grid."""
    rows = len(grid)
    cols = len(grid[0]) if rows else 0
    if rows < 3 or cols < 3:
        return grid

    # Build Gaussian kernel (5x5)
    size = 5
    half = size // 2
    kernel = []
    kernel_sum = 0.0
    for ky in range(-half, half + 1):
        row_k = []
        for kx in range(-half, half + 1):
            w = math.exp(-(kx * kx + ky * ky) / (2 * sigma * sigma))
            row_k.append(w)
            kernel_sum += w
        kernel.append(row_k)
    kernel = [[w / kernel_sum for w in row] for row in kernel]

    blurred = [[0.0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            val = 0.0
            for ky in range(-half, half + 1):
                for kx in range(-half, half + 1):
                    nr = max(0, min(rows - 1, r + ky))
                    nc = max(0, min(cols - 1, c + kx))
                    val += grid[nr][nc] * kernel[ky + half][kx + half]
            blurred[r][c] = val
    return blurred


def generate_heatmap(file_path: str, grid_size: int = 24) -> dict:
    from PIL import Image

    img = Image.open(file_path)
    if img.mode not in ("RGB",):
        img = img.convert("RGB")

    width, height = img.size
    cell_w = max(1, width // grid_size)
    cell_h = max(1, height // grid_size)

    # === Step 1: Compute global natural LSB baseline ===
    all_pixels = list(img.getdata())
    total_lsb = sum((px[0] & 1) + (px[1] & 1) + (px[2] & 1) for px in all_pixels)
    global_lsb_fraction = total_lsb / (len(all_pixels) * 3) if all_pixels else 0.5
    global_deviation = abs(global_lsb_fraction - 0.5)

    # === Step 2: Per-cell suspicion (baseline-corrected) ===
    raw_grid = []
    cell_fracs = []

    for row in range(grid_size):
        grid_row = []
        for col in range(grid_size):
            x0 = col * cell_w
            y0 = row * cell_h
            x1 = min(x0 + cell_w, width)
            y1 = min(y0 + cell_h, height)

            cell = img.crop((x0, y0, x1, y1))
            cell_pixels = list(cell.getdata())

            if not cell_pixels:
                grid_row.append(0.0)
                cell_fracs.append(global_lsb_fraction)
                continue

            lsb_sum = sum((px[0] & 1) + (px[1] & 1) + (px[2] & 1) for px in cell_pixels)
            cell_lsb = lsb_sum / (len(cell_pixels) * 3)
            cell_fracs.append(cell_lsb)

            # Baseline-corrected: how much closer to 0.5 is this cell vs the global baseline?
            cell_deviation = abs(cell_lsb - 0.5)

            if global_deviation < 0.01:
                # Image is globally near 0.5 — use raw deviation
                suspicion = max(0.0, 1.0 - cell_deviation * 6)
            else:
                # How much of the natural deviation does this cell retain?
                retention = cell_deviation / global_deviation
                # 1.0 = fully natural, 0.0 = perfectly random (fully suspicious)
                suspicion = max(0.0, min(1.0, 1.0 - retention))

            grid_row.append(round(suspicion, 4))
        raw_grid.append(grid_row)

    # === Step 3: Smooth the grid with Gaussian blur ===
    smooth_grid = _gaussian_blur_grid(raw_grid, sigma=1.0)

    # === Step 4: Render heatmap to RGBA image ===
    heatmap_img = Image.new("RGBA", (grid_size, grid_size))
    pixels_out = []
    for r in range(grid_size):
        for c in range(grid_size):
            pixels_out.append(_thermal_color(smooth_grid[r][c]))

    heatmap_img.putdata(pixels_out)

    # Scale up to original size with bilinear for smooth appearance
    heatmap_scaled = heatmap_img.resize((width, height), Image.BILINEAR)

    # === Step 5: Encode as base64 PNG ===
    buf = io.BytesIO()
    heatmap_scaled.save(buf, format="PNG")
    buf.seek(0)
    encoded = base64.b64encode(buf.read()).decode("utf-8")

    # === Stats ===
    flat = [smooth_grid[r][c] for r in range(grid_size) for c in range(grid_size)]
    avg_suspicion = sum(flat) / len(flat) if flat else 0.0
    hotspot_count = sum(1 for v in flat if v > 0.65)

    # Percentile stats for context
    sorted_vals = sorted(flat, reverse=True)
    top10_avg = sum(sorted_vals[:max(1, len(sorted_vals)//10)]) / max(1, len(sorted_vals)//10)

    return {
        "success": True,
        "heatmapBase64": encoded,
        "grid": [[round(smooth_grid[r][c], 3) for c in range(grid_size)] for r in range(grid_size)],
        "gridSize": grid_size,
        "avgSuspicion": round(avg_suspicion, 4),
        "hotspotCount": hotspot_count,
        "top10AvgSuspicion": round(top10_avg, 4),
        "globalLsbFraction": round(global_lsb_fraction, 4),
        "imageDimensions": f"{width}x{height}"
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: heatmap.py <image_path>"}))
        sys.exit(1)

    try:
        result = generate_heatmap(sys.argv[1])
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
