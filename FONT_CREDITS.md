# MIXLAB 서체 출처와 재배포 고지

공식 Google Fonts 저장소의 고정 리비전에서 글꼴과 각 디렉터리의 OFL.txt를 함께 확보했다. 다섯 서체 모두 SIL Open Font License 1.1이다. 원 저작권 및 예약 서체명 고지는 아래의 개별 라이선스 파일에 보존했다.

| 서체 | 실제 굵기 | 폰트 형식 | 폰트 바이트 | 선택 시 읽는 CSS 바이트 | 원본 완성형 한글 음절 | 출처 및 고지 |
|---|---|---|---:|---:|---:|---|
| Noto Sans KR · 본고딕 | 100–900 | WOFF2 | 3,907,976 | 5,210,747 | 11,172 | [공식 배포본](https://github.com/google/fonts/tree/9af209c2898b2f685f75fff1d41048e9aaba75d9/ofl/notosanskr) · [고지](assets/fonts/noto-sans-kr/OFL.txt) |
| Noto Serif KR · 본명조 | 200–900 | WOFF2 | 5,858,936 | 7,812,028 | 11,172 | [공식 배포본](https://github.com/google/fonts/tree/9af209c2898b2f685f75fff1d41048e9aaba75d9/ofl/notoserifkr) · [고지](assets/fonts/noto-serif-kr/OFL.txt) |
| Black Han Sans · 검은고딕 | 400 | WOFF2 | 190,336 | 253,893 | 2,581 | [공식 배포본](https://github.com/google/fonts/tree/9af209c2898b2f685f75fff1d41048e9aaba75d9/ofl/blackhansans) · [고지](assets/fonts/black-han-sans/OFL.txt) |
| Jua · 배민 주아체 | 400 | WOFF2 | 369,032 | 492,142 | 2,367 | [공식 배포본](https://github.com/google/fonts/tree/9af209c2898b2f685f75fff1d41048e9aaba75d9/ofl/jua) · [고지](assets/fonts/jua/OFL.txt) |
| Nanum Pen Script · 나눔손글씨 펜 | 400 | TRUETYPE | 3,201,664 | 4,269,000 | 11,172 | [공식 배포본](https://github.com/google/fonts/tree/9af209c2898b2f685f75fff1d41048e9aaba75d9/ofl/nanumpenscript) · [고지](assets/fonts/nanum-pen-script/OFL.txt) |

서브셋을 만들지 않았다. 네 서체는 원본 글리프를 유지한 채 WOFF2로 압축했고, 나눔손글씨 펜은 원본 TTF 바이트를 그대로 포함했다. 파일로 직접 연 편집기와 정적 호스팅에서 같은 방식으로 읽을 수 있도록 폰트 데이터를 개별 face.css에 담았다. CSS 바이트 수는 Base64를 포함한 디스크 크기다. 브라우저는 선택한 서체의 CSS만 요청한다. 메뉴와 템플릿 카드에는 원본 서체에서 직접 렌더링한 작은 표본 PNG를 사용한다.

검은고딕과 주아체의 원본에 없는 음절 및 일부 기호는 시스템 글꼴로 표시될 수 있다. 운영체제의 글꼴 구성에 따라 이모지 모양이 달라질 수 있다.

예시 배경 다섯 장의 방패·식물·트랙·커피잔·산 풍경은 이 프로젝트용으로 SVG 도형과 경로를 직접 작성해 만들었다. 외부 사진과 일러스트를 사용하지 않았다. 배경에는 영문 편집 요소를 넣었고 한글 제목은 MIXLAB에서 실제 서체를 선택해 합성했다.

## 공개 배포본 확인

2026-12-04에 GitHub Pages에서 제공한 다섯 OFL.txt의 저작권 고지와 SIL OFL 1.1 문구를 확인했다. 다섯 서체의 CSS와 고지 파일이 공개 후보와 바이트 단위로 일치했다. 시크릿 편집 세션에서 폰트 리소스는 같은 Pages 출처에서만 전송됐다. [용량과 최초 적용 시간](PUBLIC_TEST_REPORT.md)
