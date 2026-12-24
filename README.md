# COMID 사이트

분자동역학으로 두 소재가 맞닿는 면의 부착력을 평가하는 팀의 소개 사이트.
한 장짜리 정적 페이지이고 **빌드 도구가 없다.** 저장소의 파일이 그대로 사이트가 된다.

## 구조

```
index.html                  문구·구조 (한국어, 영문은 data-l 짝으로 일부)
style.css                   토큰과 레이아웃 — 색·크기 값의 단일 소스
app.js                      언어 토글 · 스크롤 하이라이트 · 시뮬레이션 패널
data/adhesion-grid.json     계면 부착력 격자 (조건별 집계)
data/bulk-grid.json         벌크 물성 격자 (조건별 집계)
assets/                     자체 생성 그림·영상만
DESIGN.md                   디자인 규칙 (값이 아니라 규칙)
SPEC.md                     요구사항 명세 v2.0
scripts/check.py            기계 검사
.github/workflows/check.yml  푸시할 때 검사 실행 (배포하지 않음)
```

## 고치는 법

| 바꾸려는 것 | 고칠 파일 |
|---|---|
| 문구 | `index.html` |
| 색·크기·간격 | `style.css`의 `:root` |
| 시뮬레이션 수치 | `data/adhesion-grid.json` (손으로 쓰지 말고 내보내기 산출물로 교체) |
| 디자인 규칙 | `DESIGN.md` |

수치는 비공개 레포(COMID 계산 플랫폼)의 내보내기 산출물로만 들어온다.
집계 로직과 데이터베이스는 이 저장소에 두지 않는다.

## 확인

```bash
python scripts/check.py        # 기계 검사
python -m http.server 8000     # 로컬 미리보기 → http://localhost:8000
```

`check.py`가 보는 것: 금지 용어, 과제 KPI 문구, 외부 호스트, 데이터 스키마와 격자,
`style.css` 색 대비, 모호어.

## 작업 흐름

브랜치에서 고치고 검사를 통과한 뒤 `main`에 합친다. 어느 브랜치든 푸시하면 Actions가
검사만 돌린다. GitHub Pages로는 배포하지 않는다.

## 알아둘 것

- 저장소는 **비공개**지만 사이트는 외부에 보인다. `index.html`과 `data/`에 비공개로 둘 자료를 넣지 않는다.
- 수치에는 조건·방법·출처를 같은 화면에 붙인다. 셋 중 하나라도 없으면 싣지 않는다.
- 자산은 자체 생성한 것만 쓴다. 외부 기관 제작 이미지는 넣지 않는다.
