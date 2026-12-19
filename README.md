# AI Workplace Guide

AI 사용 경험이 적은 사내 구성원이 **혼자 따라 하며** 실제 업무에 AI를 써 보도록 돕는 실습 중심 교육 웹사이트입니다.
사이트가 AI를 실행하지 않고, 사용자가 자신의 AI 서비스(ChatGPT, Claude 등)에서 직접 실습합니다.

- 6단계 커리큘럼(약 165분), 실습 24개, 실습용 가상 자료 7개
- 프롬프트 복사, 실습 파일 다운로드, 결과 예시, 완료 체크, 진행률(브라우저 LocalStorage 저장)
- PC·모바일 반응형, 순수 HTML/CSS/JS(외부 라이브러리·빌드 없음)

## 로컬에서 실행하기

Python이 설치되어 있다면 프로젝트 폴더에서:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

브라우저에서 http://localhost:8000 을 엽니다. 종료는 터미널에서 `Ctrl+C`.

`index.html`을 더블클릭해서 열어도 동작하도록 만들었지만(file://), 브라우저 보안 설정에 따라 진행 상황 저장이나 복사가 제한될 수 있어 위 방법을 권장합니다.

## 폴더 구조

```
index.html                 화면 뼈대
assets/css/style.css       스타일
assets/js/content.js       교육 콘텐츠(커리큘럼, 프롬프트, 예시) ← 내용 수정은 대부분 여기서
assets/js/app.js           화면 그리기, 이동, 복사, 진행률 저장, 탭
assets/img/                안내용 스크린샷(가림·번호 표시 반영본)
practice-files/            실습용 가상 문서·이미지
tools/                     이미지 생성용 HTML과 스크립트(헤드리스 Edge)
docs/                      요구사항, 결정사항, 진행 상황, 스크린샷 목록
AGENTS.md                  AI 작업자용 안내
```

## 콘텐츠 수정하기

- 문구, 프롬프트, 결과 예시: `assets/js/content.js`에서 해당 단계(`steps`)를 찾아 수정합니다.
- 프롬프트 안에서 사용자가 바꿔 쓸 부분은 `[대괄호]`로 적으면 화면에서 노란색으로 강조됩니다.
- 실습 `id`(예: `s2-t3`)는 사용자 진행 기록의 키이므로 **기존 id는 바꾸지 마세요.**
- 준비 중인 단계는 `draft` 문구를 넣으면 체크가 막히고 진행률에서 빠집니다. 공개할 때 `draft` 줄을 지우면 됩니다.
- 스크린샷 넣기: `docs/screenshots.md` 참고.

## 배포 (GitHub Pages)

아직 배포하지 않았습니다. 공개 범위와 사용할 계정이 확인된 뒤 진행합니다. 절차와 주의사항은 `docs/progress.md`의 "배포를 위해 남은 작업"을 참고하세요.

## 문서

| 문서 | 내용 |
|---|---|
| `docs/requirements.md` | 구체화한 요구사항, 커리큘럼, 실습 문서 설계 |
| `docs/decisions.md` | 주요 결정과 이유 |
| `docs/progress.md` | 현재 상태, 테스트 결과, 남은 일, 확인 필요 사항 |
| `docs/screenshots.md` | 필요한 스크린샷 목록과 넣는 방법 |
