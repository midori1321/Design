# 결(缺) — 소개 · 리딩 웹사이트

`index.html` 하나로 소개 페이지와 리더가 함께 돌아갑니다 (해시 라우팅: `#ch1`, `#o1`, `#epi`, `#read` = 이어 읽기).

- `assets/book.js` — epub에서 생성한 본문 데이터. 원고가 바뀌면 다시 생성:
  `python3 -I tools/build_book.py <압축 푼 epub의 OEBPS 폴더> assets/book.js`
- `assets/img/` — 인물 4명(도화·소원·모란·시온)과 레퍼런스 하늘/유리 이미지 (webp)
- 로컬 확인: `python3 -m http.server` 후 http://localhost:8000
