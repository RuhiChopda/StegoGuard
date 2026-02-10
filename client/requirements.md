## Packages
recharts | For risk score gauges and stats visualization
framer-motion | For scanning animations and transitions
clsx | Utility for conditional class names
tailwind-merge | Utility for merging tailwind classes
lucide-react | Icon set (already in base, but emphasizing usage)

## Notes
Tailwind Config - extend fontFamily:
fontFamily: {
  mono: ["'Space Mono'", "'JetBrains Mono'", "monospace"],
  sans: ["'Inter'", "sans-serif"],
  display: ["'Orbitron'", "sans-serif"],
}

API Integration:
- Upload endpoint expects `multipart/form-data`
- Stats endpoint returns system metrics
- Scans list and details endpoints available
