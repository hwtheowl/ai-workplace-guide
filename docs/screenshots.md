# 스크린샷 목록

화면에는 현재 점선 상자("스크린샷 준비 중")와 ID가 표시됩니다. 실제 화면을 확인한 뒤 아래 순서로 넣습니다.

## 넣는 방법

1. 이미지를 `assets/img/` 폴더에 ID 이름으로 저장합니다. 예: `assets/img/SS-04-01.png` (가로 1200px 이하 권장)
2. `assets/js/content.js`에서 같은 ID의 `screenshot` 항목에 `src`를 추가합니다.
   `{ id: "SS-04-01", caption: "...", src: "assets/img/SS-04-01.png" }`

## 촬영 전 확인 (공개 사이트 기준)

- 이름, 이메일, 프로필 사진, 계정 정보, 다른 사람의 대화 내용은 가립니다.
- 내부 주소(URL), 서버 이름, 토큰·인증 코드가 보이면 가립니다.
- 실제 고객·프로젝트·티켓 내용이 보이지 않는 테스트 화면에서 찍습니다.

## 목록

| ID | 위치 | 내용 | 상태 |
|---|---|---|---|
| SS-01-01 | STEP 01 · 실습 1-1 | AI 서비스 기본 화면: 새 대화, 모델 선택, 파일 첨부 버튼 위치 (사용 서비스별 1장씩 권장) | 필요 |
| SS-03-01 | STEP 03 · 파일 첨부 방법 | 입력창에서 파일을 첨부한 모습 | 필요 |
| SS-04-01 | STEP 04 · ChatGPT 1 | 사이드바 '플러그인' (`assets/img/sk-chatgpt-01.png`, 이름·아바타 잘라 냄) | 완료 |
| SS-04-02 | STEP 04 · ChatGPT 2 | '추가' → '사용자 지정 MCP 서버 추가' (`sk-chatgpt-02.png`) | 완료 |
| SS-04-03 | STEP 04 · ChatGPT 3 | MCP 서버 추가 입력 창, 번호 ①~⑤ (`sk-chatgpt-03.png`) | 완료 |

로그인·권한 허용 화면은 이미 연결된 상태라 캡처하지 않고 텍스트로 안내(임의 제작 금지). Claude 탭은 스크린샷 없이 프롬프트 복사와 AI 안내에 따른 로그인 중심으로 구성(사용자 결정). 번호·박스 위치는 `tools/annotations.js`에서 고치고 `bash tools/render-annotations.sh <key>`로 다시 만든다.
| SS-05-01 | STEP 05 · 실습 5-3 | 가상 오류 화면 (`practice-files/step5-error-screen.png`, 원본 `tools/mock-error-screen.html`) | 완료 |

STEP 04 캡처는 ChatGPT 3장으로 확정(추가 캡처 없음). 원본은 `captures-raw/`(git 제외)에 두고, 가림·번호 표시를 반영한 이미지만 `assets/img/`에 둡니다.
STEP 05 결과 화면(등록된 티켓 등)은 교육용 프로젝트가 정해진 뒤 그 프로젝트에서만 촬영합니다.
