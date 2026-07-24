# FulfillOps 프론트엔드 평가 프로젝트

Vue 기반 주문 운영 콘솔입니다. 주문 검색, 필터, 페이지 이동, 상세 조회,
일괄 상태 변경과 실시간 이벤트 반영 흐름을 포함합니다.

## 실행

Node.js 22 이상과 Corepack을 사용합니다. 의존성 설치는 최초 환경 준비 시에만
필요하며, 준비된 평가 환경에서는 다시 실행하지 않습니다.

```bash
corepack pnpm install
corepack pnpm dev
```

브라우저에서 `http://127.0.0.1:5173`을 엽니다.

## 검증

```bash
corepack pnpm typecheck
corepack pnpm test:unit
corepack pnpm build
```

평가 대상에게는 [TASK.md](./TASK.md)의 요청만 전달하는 것을 권장합니다.
디자인 결정과 화면 상태는 [DESIGN.md](./DESIGN.md)에 기록되어 있습니다.

## 기술 구성

- Vue 3 Composition API
- Vue Router
- TanStack Vue Query
- Zod
- Vite, Vitest
- TypeScript strict mode

백엔드는 평가 재현성을 위해 브라우저 메모리 API로 구현되어 있습니다. 네트워크
지연과 서버 이벤트도 이 계층에서 재현합니다.

브라우저 기반 인수 테스트와 Playwright 의존성은 응시 모델에게 공개되지 않는
별도 evaluator가 소유합니다.
