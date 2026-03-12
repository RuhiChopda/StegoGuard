"""
Generates a real steganography heatmap by:
1. Dividing the image into a grid of cells
2. Measuring LSB randomness (deviation from 0.5) in each cell
3. Rendering a colored heatmap PNG encoded as base64
"""
import sys
import json
import base64
import math
import io
import warnings
warnings.filterwarnings("ignore")

def generate_heatmap(file_path, grid_size=16):
    from PIL import Image, ImageFilter

    img = Image.open(file_path)
    if img.mode not in ("RGB",):
        img = img.convert("RGB")

    width, height = img.size
    cell_w = max(1, width // grid_size)
    cell_h = max(1, height // grid_size)

    # Build a suspicion grid
    grid = []
    for row in range(grid_size):
        grid_row = []
        for col in range(grid_size):
            x0 = col * cell_w
            y0 = row * cell_h
            x1 = min(x0 + cell_w, width)
            y1 = min(y0 + cell_h, height)

            cell = img.crop((x0, y0, x1, y1))
            pixels = list(cell.getdata())

            if not pixels:
                grid_row.append(0.0)
                continue

            lsb_sum = sum((px[0] & 1) + (px[1] & 1) + (px[2] & 1) for px in pixels)
            total_bits = len(pixels) * 3
            lsb_fraction = lsb_sum / total_bits  # 0.5 = fully random = suspicious

            # deviation from 0.5: 0 = max suspicious, 0.5 = natural
            deviation = abs(lsb_fraction - 0.5)
            suspicion = max(0.0, 1.0 - (deviation * 4))  # 0-1
            grid_row.append(round(suspicion, 3))

        grid.append(grid_row)

    # Render the heatmap as a colored PNG
    heatmap_img = Image.new("RGBA", (grid_size, grid_size))
    pixels_out = []
    for row in grid:
        for val in row:
            # val: 0 = safe (green), 1 = suspicious (red)
            r = int(val * 255)
            g = int((1 - val) * 180)
            b = 30
            a = int(val * 200 + 30)  # More suspicious = more opaque
            pixels_out.append((r, g, b, a))

    heatmap_img.putdata(pixels_out)

    # Scale up to original image size with nearest-neighbor (blocky, forensic look)
    heatmap_scaled = heatmap_img.resize((width, height), Image.NEAREST)

    # Encode as base64 PNG
    buf = io.BytesIO()
    heatmap_scaled.save(buf, format="PNG")
    buf.seek(0)
    encoded = base64.b64encode(buf.read()).decode("utf-8")

    # Compute overall suspicion
    flat = [v for row in grid for v in row]
    avg_suspicion = sum(flat) / len(flat)
    hotspot_count = sum(1 for v in flat if v > 0.7)

    return {
        "success": True,
        "heatmapBase64": encoded,
        "grid": grid,
        "gridSize": grid_size,
        "avgSuspicion": round(avg_suspicion, 4),
        "hotspotCount": hotspot_count,
        "imageDimensions": f"{width}x{height}"
    }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Usage: heatmap.py <image_path>"}))
        sys.exit(1)

    file_path = sys.argv[1]
    try:
        result = generate_heatmap(file_path)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
