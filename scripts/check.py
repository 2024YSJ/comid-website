"""배포 전 기계 검사 — 통과해야 배포한다 (NFR-003).

규칙의 근거는 SPEC.md 와 DESIGN.md 에 있다. 여기서는 기계로 확인할 수 있는 것만 본다.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ALLOWED_HOSTS = {"fonts.googleapis.com", "fonts.gstatic.com"}

FORBIDDEN_TERMS = [
    "박리", "수분 손상", "강옥", "석영", "적철석", "골재",
    "LAMMPS", "힘장",
]

# 과제 목표값(KPI)은 싣지 않는다 (SPEC FR-010)
KPI_PATTERNS = [
    r"검출률\s*9\d", r"사이클\s*오차", r"CV\s*30\s*%", r"무인\s*연속\s*8",
]

VAGUE_WORDS = [
    "빠른", "적절한", "충분한", "쉬운", "간단한", "유연한", "사용자 친화",
    "견고한", "효율적", "최적의", "혁신적", "최첨단", "정밀한", "신뢰성 높은",
    "용이한",
]

# AI 글의 지문 — 수사적 대구 (DESIGN.md §8)
AI_TELLS = [r"끝나지 않습니다", r"그래야 결과끼리"]


def fail(msg: str) -> None:
    print(f"  FAIL  {msg}")


def main() -> int:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "style.css").read_text(encoding="utf-8")
    bad = 0

    print("[1] 금지 용어")
    hits = [t for t in FORBIDDEN_TERMS if t in html]
    if hits:
        fail(f"{hits}")
        bad += 1
    else:
        print("  ok    0건")

    print("[2] 과제 KPI 문구")
    hits = [p for p in KPI_PATTERNS if re.search(p, html)]
    if hits:
        fail(f"{hits}")
        bad += 1
    else:
        print("  ok    0건")

    print("[3] 외부 호스트")
    hosts = set(re.findall(r"https://([a-z0-9.\-]+)", html))
    extra = hosts - ALLOWED_HOSTS
    if extra:
        fail(f"허용 밖: {sorted(extra)}")
        bad += 1
    else:
        print(f"  ok    {sorted(hosts)}")

    print("[4] 외부 앵커")
    anchors = re.findall(r'<a [^>]*href="([^"]+)"', html)
    outside = [a for a in anchors if a.startswith("http")]
    if outside:
        fail(f"{outside}")
        bad += 1
    else:
        print(f"  ok    내부 앵커 {len(anchors)}개")

    print("[5] 모호어")
    hits = [w for w in VAGUE_WORDS if w in html]
    if hits:
        fail(f"{hits}")
        bad += 1
    else:
        print("  ok    0건")

    print("[6] 수사적 대구")
    hits = [p for p in AI_TELLS if re.search(p, html)]
    if hits:
        fail(f"{hits}")
        bad += 1
    else:
        print("  ok    0건")

    print("[7] 데이터 스키마와 격자")
    data = json.loads((ROOT / "data" / "adhesion-grid.json").read_text(encoding="utf-8"))
    need = {"schema", "generated", "fixed", "axes", "cells", "modes"}
    missing = need - set(data)
    if missing:
        fail(f"필드 누락 {sorted(missing)}")
        bad += 1
    elif not data["generated"].get("source") or not data["generated"].get("aggregated_on"):
        fail("generated.source 또는 aggregated_on 이 비어 있다")
        bad += 1
    else:
        axes = data["axes"]
        full = len(axes["mineral"]) * len(axes["hyd"]) * len(axes["T"]) * len(axes["rate"])
        n = len(data["cells"])
        empty = [k for k, v in data["cells"].items() if v.get("wos") is None]
        if empty:
            fail(f"값이 빈 조합 {len(empty)}개")
            bad += 1
        else:
            print(f"  ok    {n}/{full} 조합, 빈 값 0")

    print("[8] 색 대비 — 본문에 쓰면 안 되는 색")
    # --warm 은 큰 글자·비텍스트 전용 (DESIGN.md §2)
    if re.search(r"(?:^|[;{\s])color\s*:\s*var\(--warm\)", css):
        fail("color: var(--warm) 사용 — --warm-ink 를 쓸 것")
        bad += 1
    else:
        print("  ok    --warm 을 글자색으로 쓰지 않음")

    print()
    if bad:
        print(f"검사 실패 {bad}건 — 배포하지 않는다")
        return 1
    print("전부 통과")
    return 0


if __name__ == "__main__":
    sys.exit(main())
