#!/usr/bin/env python3
"""Copy the calculator (master copy in this folder) into every project that uses it, then rebuild their pages.

    python3 scientific-calculator/sync.py

Add a line to TARGETS when another subject starts to use the calculator."""
import os, shutil, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FILES = ["calc-engine.js", "calc.js"]
# (folder that receives the two files, command that rebuilds the pages there or None)
TARGETS = [
    (os.path.join(ROOT, "IGCSE Physics 0625", "assets"), ["python3", ".claude/igcse-src/build_pages.py", "IGCSE Physics 0625"]),
]
for folder, rebuild in TARGETS:
    for f in FILES:
        shutil.copy2(os.path.join(HERE, f), os.path.join(folder, f))
    print("copied to", os.path.relpath(folder, ROOT))
    if rebuild:
        subprocess.run(rebuild, cwd=ROOT, check=True)
