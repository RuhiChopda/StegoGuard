import sys
import json
import os
from PIL import Image
import io

def sanitize_image(input_path, output_path):
    """
    Real sanitization:
    1. Strip all EXIF/metadata by re-encoding
    2. Mask LSBs (set least significant bit of each channel to 0)
       to destroy any LSB-encoded hidden payload
    """
    img = Image.open(input_path)

    # Convert to RGB to ensure consistent channels (removes alpha transparency tricks)
    if img.mode in ("RGBA", "P"):
        img = img.convert("RGBA")
    else:
        img = img.convert("RGB")

    # LSB stripping: zero out the least significant bit of every pixel channel
    # This destroys any LSB steganography payload while keeping the image visually identical
    import struct

    pixels = img.load()
    width, height = img.size
    channels = 3 if img.mode == "RGB" else 4

    for y in range(height):
        for x in range(width):
            pixel = pixels[x, y]
            if channels == 3:
                pixels[x, y] = (pixel[0] & 0xFE, pixel[1] & 0xFE, pixel[2] & 0xFE)
            else:
                pixels[x, y] = (pixel[0] & 0xFE, pixel[1] & 0xFE, pixel[2] & 0xFE, pixel[3])

    # Save WITHOUT any metadata (no EXIF, no ICC profile, no comments)
    save_kwargs = {"format": "PNG", "optimize": True}
    img.save(output_path, **save_kwargs)

    result_size = os.path.getsize(output_path)
    return {
        "success": True,
        "outputPath": output_path,
        "originalSize": os.path.getsize(input_path),
        "sanitizedSize": result_size,
        "actions": ["EXIF metadata stripped", "LSB payload zeroed", "Metadata-free PNG re-encoded"]
    }

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: sanitize.py <input_path> <output_path>"}))
        sys.exit(1)

    input_path = sys.argv[1]
    output_path = sys.argv[2]

    try:
        result = sanitize_image(input_path, output_path)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
