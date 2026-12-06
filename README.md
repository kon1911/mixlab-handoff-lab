# MIXLAB · 마지막 이동 한 번 되돌리기

과제 5 STEP 00 시작본. [과제 3 고정 커밋](https://github.com/kon1911/mixlab-image-studio/tree/be3b8398bf336c6e57054c152865f2194c28ae7e)의 편집기 HTML·CSS·JS와 assets를 가져왔다. index.html을 열면 편집기가 실행된다. 원본의 글꼴 라이선스는 assets/fonts와 FONT_CREDITS.md에 있다.

## 검사 실행

Node.js 22 이상, npm 및 데스크톱 Chrome 또는 Edge를 설치한 환경에서 저장소 루트에서 실행한다.

```sh
node tests/check.cjs
```

첫 실행은 필요한 playwright-core 1.57.0을 npm으로 설치하므로 네트워크가 필요하다. 이후 같은 환경에서 한 명령으로 재실행한다. 각 줄에 ID, PASS/FAIL, 이유를 출력한다. 전체 통과는 종료 코드 0, 실패 포함은 1이다. 브라우저·의존성 준비 실패 시 회차를 미실행으로 기록한다. 검사 중 종료한 회차는 중단으로 기록한다.

## 세션 진행

A와 B 모두 최대 60분·사용자 요청 8회. 공통 요청은 [FIRST_REQUEST.txt](FIRST_REQUEST.txt), 판정 기준은 [CHECKS.md](CHECKS.md), 역할 전환과 재현 기록은 [HANDOFF.md](HANDOFF.md)에 있다. A는 버튼 기본 복원 후 첫 전체 검사 직후 구현을 중단한다. B는 A 종료 커밋에서 새 세션을 열고 수정 전 전체 검사부터 실행한다. A/B의 시간과 요청 수는 플랫폼 실측값으로 기록한다. 고정 검사 10개를 실행해 FAIL이 하나 이상인 한 회차는 오류 1회이며 B 최초 재현에도 같은 규칙을 적용한다. STEP 00의 기준 확인은 A/B 회차에 포함하지 않는다.
