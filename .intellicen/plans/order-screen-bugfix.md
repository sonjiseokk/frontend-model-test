# IntellicenHarness Worker

## 작업 계획

- [x] useOrdersQuery queryKey에 status/dateRange/sort 전체 필드 포함
- [x] orderApi bulkUpdateOrders가 updated 주문을 emit하도록 수정 (900ms 지연 유지)
- [x] OrdersView/OrderTable 선택 상태를 order id 기반으로 전환 (props/emits/:key 포함)
- [x] OrdersView에 route.query watch 추가 (deep equal 가드)
- [x] 신규 단위 테스트 추가 (queryKey 반영, updated emit 검증)
- [ ] 검증: corepack pnpm typecheck / test:unit / build

## 근거 및 자문 요약

- 의도/범위: 주문 관리 화면 4가지 버그 수정 (필터 미반영 queryKey, stale emit으로 상태 되돌림, index 기반 선택 오변경, route 미동기화)
- 핵심 조사 근거: useOrdersQuery.ts:8 키 누락, orderApi.ts:78-80 stale emit, OrdersView.vue:42/43/66-71/118-122, OrderTable.vue:11/20/77, useOrderEvents.ts prefix 매칭 호환 확인
- PlanConsult 판단: 4건 수정안 모두 타당. 추가로 OrderTable :key="order.id" 동반 수정, emit 타입 변경, deep equal 가드 권고. 기존 테스트(orderData.test.ts) 영향 없음.
- Worker 결정: PlanConsult 권장안 채택 (route watch 시 기존 filters.value 선갱신 유지+가드, :key id 기반 수정, updated emit+900ms 지연 유지)

## 작업 및 산출물 상세

- 변경 대상: src/composables/useOrdersQuery.ts, src/api/orderApi.ts, src/views/OrdersView.vue, src/components/OrderTable.vue, tests/unit/ 신규 테스트
- 접근 방식: queryKey 명시적 필드 나열(객체 직렬화 금지), updatedById Map 재사용 emit, selectedOrderIds ref 전환, watch+parseRouteFilters deep equal 가드
- 영향 범위: onMutate/onError/onSuccess의 ordersQuery.queryKey.value 참조는 무영향 유지, invalidateQueries(["orders"]) prefix 매칭 유지

## 리스크 및 확인 필요

- placeholderData가 키 변경 시 previous를 못 가져올 수 있음 (동작 변화 허용, 확인)
- bulk update 중 필터 변경 시 optimistic 데이터가 이전 키에만 적용되는 기존 경계 케이스 (수정 대상 아님)
- 검증 기준: typecheck/test:unit/build 종료 코드 0, 신규 테스트 PASS

## Review Notes

최종 확인(읽기 전용): 소스 수정 4건과 신규 테스트 tests/unit/orderBugfix.test.ts(219행)가 디스크에 반영됨을 CodeGraph+read로 확인. 테스트 import가 실제 export와 일치함을 정적 대조로 확인. 검증 checkbox(typecheck/test:unit/build)는 이 호스트에서 셸 실행 금지로 미실행 상태로 남김 — 완료 처리하지 않음.
