import json
import re
import os
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
src_file = backend_dir / "total_585_category.ts"

content = src_file.read_text(encoding="utf-8")

pattern = re.compile(r'\{\s*query:\s*["\']([^"\']+)["\'],\s*expectedSubcategory:\s*["\']([^"\']+)["\']\s*\}')
matches = pattern.findall(content)

print(f"Extracted {len(matches)} queries from {src_file.name}")

out_dir = backend_dir / "data"
out_dir.mkdir(parents=True, exist_ok=True)
out_file = out_dir / "dataset_585.json"

data = [{"id": i + 1, "query": q, "expectedSubcategory": code} for i, (q, code) in enumerate(matches)]

with open(out_file, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)

print(f"Saved {len(data)} test cases to {out_file}")
