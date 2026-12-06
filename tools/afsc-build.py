#!/usr/bin/env python3
"""Build afsc/afocd.js for the AFSC Explorer from the AFOCD text.

Usage:  python3 tools/afsc-build.py <AFOCD text file> afsc/afocd.js

The input is the text of the Department of the Air Force Officer
Classification Directory (AFOCD), for example the 31 Oct 2026 edition saved
from the PDF as plain text. The script finds every AFSC and SFSC entry in
Section II (Specialty Summary, Duties and Responsibilities, Qualifications,
Shredouts) and writes the full text of each one, by its base code (11F, 17S,
19G ...), as numbered paragraphs. The cards themselves (names, plain-language
summaries, degree tiers, badges) are written by hand in afsc/data.js; only the
"Full AFOCD text" fold comes from this file, so a new AFOCD edition is one rerun
plus a check of afsc/data.js for new, renamed or removed codes.
"""
import json
import re
import sys

src, dst = sys.argv[1], sys.argv[2]
text = open(src, encoding="utf-8", errors="replace").read()
text = re.sub(r"[-]", "", text).replace("\r", "")
lines = text.split("\n")

# drop page footers: "DAFOCD, <date>" then a page number
edition = ""
out, i = [], 0
while i < len(lines):
    s = lines[i].strip()
    if re.fullmatch(r"DAFOCD, \d{1,2} \w{3} \d{2}", s):
        edition = edition or s.replace("DAFOCD, ", "")
        if i + 1 < len(lines) and re.fullmatch(r"\d+", lines[i + 1].strip()):
            i += 2
            continue
        i += 1
        continue
    out.append(lines[i].rstrip())
    i += 1
L = out

start = next(i for i, l in enumerate(L) if l.strip() == "SECTION II")
end = next(i for i, l in enumerate(L) if l.strip() == "Appendix A" and i > start)

HDR = re.compile(r"^(?:AFSC|SFSC) (\d{2}[A-Z0-9]\d[A-Z0-9*]*|\d{2}C0)\s*,?\s*"
                 r"(Staff|Qualified|Entry|Aircraft Commander|Qualified Pilot/Copilot|Flight Lead|Wingman|"
                 r"Intermediate|Entry/Student|Entry Level)?\s*$")

entries, cur = {}, None
i = start
while i < end:
    s = L[i].strip()
    if HDR.match(s):
        codes = []
        while i < end and HDR.match(L[i].strip()):
            codes.append(HDR.match(L[i].strip()).group(1))
            i += 1
        title = L[i].strip()
        i += 1
        changed = ""
        if i < end and L[i].strip().startswith("("):
            changed = L[i].strip().strip("()")
            i += 1
        base = re.sub(r"[*]", "", codes[0])
        base = base[:3] if not base.endswith("C0") else base[:4]
        cur = {"title": title.title(), "changed": changed, "levels": codes, "body": []}
        entries[base] = cur
        continue
    if re.search(r"(UTILIZATION FIELD|CAREER AREA)", s) and s.isupper():
        cur = None
    elif cur is not None:
        cur["body"].append(s)
    i += 1


def paragraphs(body):
    """Join wrapped lines, then start a new paragraph at each numbered item."""
    joined = re.sub(r"\s+", " ", " ".join(x for x in body if x)).strip()
    parts = re.split(r"\s(?=(?:\d\.){1,4}\d*\.?\s[A-Z(])|\s(?=\d\.\s?\*?Specialty Shredouts)|\s(?=NOTE:)", " " + joined)
    return [p.strip() for p in parts if p.strip()]


data = {}
for code, e in entries.items():
    data[code] = {"title": e["title"], "changed": e["changed"], "text": paragraphs(e["body"])}

with open(dst, "w", encoding="utf-8") as f:
    f.write("/* Built by tools/afsc-build.py from the AFOCD (" + edition + "). Do not edit by hand:\n"
            "   rerun the script on a new edition. code -> {title, changed, text: [paragraphs]} */\n")
    f.write("window.AFOCD = {\"edition\":" + json.dumps(edition) + ",\"codes\":{\n")
    f.write(",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False) for k, v in data.items()))
    f.write("\n}};\n")
print(len(data), "codes,", "edition", edition)
