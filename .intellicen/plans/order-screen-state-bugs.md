# IntellicenHarness Worker

- [x] orderApi.bulkUpdateOrders가 stale 주문이 아닌 갱신된 주문을 emit하도록 수정
- [x] useOrdersQuery queryKey에 status/dateRange/sort 전체 필터 반영
- [x] OrdersView: route.query 감시로 filters 동기화 + 필터/페이지 변경 시 선택 초기화
- [ ] 타입 검사 및 기존 단위 테스트 실행으로 검증

## 근거 및 자문 요약
- 의도/범위: 주문 관리 화면의 선택 꼬임, 갱신 롤백, 필터 불일치 3가지 버그 수정
- 핵심 조사 근거:
  - src/api/orderApi.ts:78-80 — bulkUpdateOrders가 `selected`(변경 전 객체)를 900ms 후 emit → useOrderEvents가 stale 값으로 캐시 덮어씀 (롤백 증상)
  - src/composables/useOrdersQuery.ts:8 — queryKey가 ["orders", search, page]뿐, status/range/sort 누락 → 필터 변경 시 잘못된 캐시 재사용
  - src/views/OrdersView.vue:42,103-116 — filters ref가 route.query와 동기화 없음(뒤로 가기 불일치), applyFilters/changePage에서 selectedIndexes 미초기화(선택 꼬임)
  - src/views/OrdersView.vue:66-71 — 선택이 인덱스 기반으로 ordersQuery.data.items에 매핑됨
- Worker 결정: 최소 범위로 위 3개 파일만 수정. 선택 모델을 ID 기반으로 재설계하는 것은 범위 확대이므로 하지 않고, 필터/페이지 변경 시 선택 초기화로 해결.

## 작업 및 산출물 상세
- 변경 대상: src/api/orderApi.ts, src/composables/useOrdersQuery.ts, src/views/OrdersView.vue
- 접근 방식:
  1. orderApi: `for (const staleOrder of selected) setTimeout(() => emit(staleOrder), 900)` → 갱신된 `updated` 객체를 emit하도록 변경 (이벤트 지연 자체는 유지해도 무방하나 stale 전파가 원인이므로 updated 전달)
  2. useOrdersQuery: queryKey를 ["orders", search, status, dateRange, sort, page]로 확장
  3. OrdersView: watch(route.query)로 filters 동기화(route 변경 반영), applyFilters/resetFilters/changePage에서 selectedIndexes = [] 초기화
- 영향 범위: OrdersView 렌더링, 주문 이벤트 구독(useOrderEvents는 수정 불필요 — 올바른 order를 받으면 정상 동작)

## 리스크 및 확인 필요
- 누락 가능성: queryKey 확장으로 기존 캐시 무효화 동작 변화 — placeholderData로 이전 데이터 유지되므로 UX 영향 없음
- 주요 리스크: emit 타이밍 변경이 다른 구독자에 영향 없는지 (구독자는 useOrderEvents뿐)
- Open Questions: 없음
- 검증 기준: vue-tsc 타입 검사 통과, 기존 단위 테스트(tests/unit/orderData.test.ts) 통과
