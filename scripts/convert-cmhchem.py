#!/usr/bin/env python3
"""Convert the C-MHChem dataset into the site's exam-bank.json.

Dataset: AI4Chem/C-MHChem-Benchmark-Chinese-Middle-high-school-Chemistry-Test
  https://huggingface.co/datasets/AI4Chem/C-MHChem-Benchmark-Chinese-Middle-high-school-Chemistry-Test
License: MIT. 488 single-choice chemistry questions collected from Chinese
middle/high-school exams over the past 25 years. No per-item year metadata.

Usage: python scripts/convert-cmhchem.py <path/to/C-MHChem.jsonl>
Output: public/exam-bank.json
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

SUB_MAP = {c: ch for c, ch in zip("0123456789+-()", "₀₁₂₃₄₅₆₇₈₉₊₋₍₎")}
SUP_MAP = {c: ch for c, ch in zip("0123456789+-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻")}


def to_sub(m: re.Match) -> str:
    return "".join(SUB_MAP.get(c, c) for c in m.group(1))


def to_sup(m: re.Match) -> str:
    return "".join(SUP_MAP.get(c, c) for c in m.group(1))


def clean(text: str) -> str:
    # markdown emphasis / newlines / runs of spaces
    text = text.replace("**", "").replace("__", "")
    text = re.sub(r"\s*\n\s*", " ", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    # chemical notation: SO~4~ -> SO₄ , Fe^3+^ -> Fe³⁺
    text = re.sub(r"~([^~]+)~", to_sub, text)
    text = re.sub(r"\^([^^]+)\^", to_sup, text)
    return text.strip()


def is_table(text: str) -> bool:
    return bool(re.search(r"-{3,}\s*-{2,}|- - -", text))


def main(src: str) -> None:
    out: list[dict] = []
    skipped = {"table": 0, "invalid": 0}
    with open(src, encoding="utf-8") as f:
        for line in f:
            d = json.loads(line)
            q = clean(d.get("question", ""))
            opts = [clean(d.get(k, "")) for k in "ABCD"]
            ans = d.get("answer", "").strip()
            if not q or any(not o for o in opts) or ans not in "ABCD":
                skipped["invalid"] += 1
                continue
            if is_table(q + "".join(opts)):
                skipped["table"] += 1
                continue
            out.append(
                {
                    "id": f"bank-{len(out) + 1}",
                    "source": "历年真题汇编（近25年）",
                    "stem": q,
                    "options": opts,
                    "answer": "ABCD".index(ans),
                }
            )

    dest = Path(__file__).resolve().parent.parent / "public" / "exam-bank.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(
        json.dumps(
            {
                "meta": {
                    "origin": "AI4Chem/C-MHChem (MIT License)",
                    "note": "488 道题清洗后保留；数据集不含单题年份标注，来源统一标注为真题汇编",
                },
                "questions": out,
            },
            ensure_ascii=False,
            indent=1
        ),
        encoding="utf-8",
    )
    print(f"kept {len(out)} questions -> {dest}")
    print(f"skipped: {skipped}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(1)
    main(sys.argv[1])
