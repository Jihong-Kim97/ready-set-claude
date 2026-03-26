# 🚀 Ready Set Claude

> **Claude Code 최적화 + 자동 최신화 도구**  
> 설정 분석, 원클릭 최적화, 실시간 대시보드, 자동 다이제스트

[![npm version](https://img.shields.io/npm/v/ready-set-claude.svg)](https://www.npmjs.com/package/ready-set-claude)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## ✨ 왜 Ready Set Claude?

Claude Code는 강력하지만, 설정이 복잡합니다.

- CLAUDE.md, settings.json, .mcp.json, hooks.json, 커스텀 명령어...
- 어떤 MCP 서버를 설치해야 하는지?
- 새 기능이 나왔을 때 어떻게 반영하는지?

**Ready Set Claude(rsc)** 는 이 모든 걸 자동화합니다.

```bash
npm i -g ready-set-claude
rsc optimize  # 한 줄로 설정 최적화
```

## 📦 설치

```bash
npm install -g ready-set-claude
```

## 🎯 주요 기능

### 1. 설정 건강도 분석 + 원클릭 최적화

```bash
rsc optimize
```

10개 항목을 자동 분석하고, **모두 원클릭으로 적용**합니다:

| 항목 | 적용 방식 |
|------|----------|
| CLAUDE.md 자동 생성 | 프로젝트 분석 후 생성 |
| 프로젝트 구조/기술 스택/컨벤션 섹션 | CLAUDE.md에 자동 추가 |
| 권한 설정 (allow/deny) | settings.json 병합 |
| MCP 설정 (.mcp.json) | 파일 자동 생성 |
| Context7 / Tavily MCP | 원클릭 설치 |
| Hooks 설정 | 템플릿 자동 생성 |
| 커스텀 슬래시 명령어 | 샘플 명령어 생성 |

### 2. 웹 대시보드

```bash
rsc dashboard
```

Dark Navy 테마의 실시간 대시보드:
- **건강도 게이지** — 0~100점 시각화
- **카탈로그** — Skills/MCP/Repos 25개 (원클릭 설치)
- **버전 관리** — 스냅샷 저장/비교/롤백

### 3. 정보 수집 + 다이제스트

```bash
rsc digest fetch    # 최신 정보 수집
rsc digest          # 다이제스트 보기 + 인터랙티브 적용
```

- **GitHub Releases** — claude-code, claude-code-skills, context7 등 추적
- **YouTube** — Supadata API로 자막 분석, 설정 팁 추출
- **수동 큐레이션** — `rsc curate add`

### 4. 프로필 시스템

```bash
rsc profile
```

4가지 프리셋을 **원클릭 적용** (settings + MCP + CLAUDE.md 한 번에):

- 🖥️ **풀스택 개발자** — React, Node, Context7, TaskMaster
- 📊 **데이터 사이언티스트** — Python, Jupyter, Type hints
- 🔧 **DevOps 엔지니어** — Docker, Terraform, K8s
- ✍️ **콘텐츠 크리에이터** — SEO, Tavily 웹 검색

### 5. 설정 버전 관리

```bash
rsc version list     # 스냅샷 목록
rsc version save     # 수동 스냅샷
rsc version restore  # 롤백
rsc version diff     # 버전 간 비교
```

모든 최적화/프로필 적용 전에 **자동 백업**됩니다.

## 📋 전체 명령어

```
rsc init                  🚀 초기 설정 위자드
rsc optimize [--apply]    🔍 설정 분석 + 원클릭 최적화
rsc health                🏥 건강도 체크
rsc dashboard             🖥️ 웹 대시보드
rsc catalog list|search   📚 카탈로그
rsc digest [fetch|list]   📰 다이제스트
rsc curate [add|list]     📌 수동 큐레이션
rsc profile [apply <id>]  👤 프로필 적용
rsc version [list|save]   💾 버전 관리
```

## 🏗️ 기술 스택

- **TypeScript** — ESM, strict mode
- **Node.js** — 내장 http 서버 (프레임워크 없음)
- **Commander** — CLI 파싱
- **Inquirer** — 인터랙티브 프롬프트
- **Chalk** — 터미널 스타일링

## 📁 데이터 저장 위치

| 항목 | 경로 |
|------|------|
| 설정 스냅샷, 다이제스트 | `~/.ready-set-claude/` |
| Claude Code 설정 | `~/.claude/settings.json` |
| 프로젝트 MCP | `.mcp.json` |

## 📄 라이선스

MIT
