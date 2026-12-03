# IntellicenHarness Worker

## 작업 계획

- [x] orderApi.ts bulkUpdateOrders의 stale emit 수정 (emit(staleOrder) → emit(updatedOrder))
- [x] useOrdersQuery.ts queryKey에 status/dateRange/sort 추가
- [x] OrdersView.vue route.query → filters 단방향 watch 추가 (push 없음, 동일 값 skip)
- [x] OrdersView.vue 필터/페이지 변경 시 선택 초기화 + onSuccess 토스트를 command.orderIds.length 기반 수정
- [-] typecheck + unit test + build 검증

## 근거 및 자문 요약

- 의도/범위: 주문 관리 화면 3가지 증상(오선택 변경, 상태 되돌아감, 뒤로가기 필터 불일치)의 원인 수정
- 핵심 조사 근거 (CodeGraph로 원문 확인):
  1. src/api/orderApi.ts:78-80 — bulkUpdateOrders가 업데이트 전 스냅샷(staleOrder)을 900ms 후 emit → useOrderEvents의 setQueriesData가 캐시를 이전 상태로 되돌림 (증상 2)
  2. src/composables/useOrdersQuery.ts:8 — queryKey가 ["orders", search, page]뿐, status/dateRange/sort 누락 → 필터 변경 시 같은 캐시 키 + placeholderData로 이전 데이터 표시 (증상 1·3 목록 오염)
  3. src/views/OrdersView.vue:42 — filters ref가 setup 시 1회 초기화, route.query watch 없음 → 뒤로 가기 시 불일치 (증상 3)
  4. src/views/OrdersView.vue:43,66-71 — selectedIndexes가 페이지 인덱스 기반인데 필터/페이지 변경 시 초기화 없음 → 다른 주문이 선택된 것처럼 동작 (증상 1)
  5. src/views/OrdersView.vue:97 — onSuccess에서 selectedOrderIds.value.length 사용이지만 :98에서 먼저 초기화되어 항상 "0건" 표시
- PlanConsult 판단: 4개 진단 모두 타당. emit(updated) 1줄 수정, queryKey 전체 필터 포함, route→filters 단방향 watch(watch 콜백에서 router.push 금지), 선택은 최소 변경으로 필터/페이지 변경 시 selectedIndexes 초기화. onMutate의 ordersQuery.queryKey.value 동적 참조는 키 확장 후에도 호환. invalidateQueries prefix 매칭 영향 없음.
- Worker 결정: 선택 모델은 최소 변경(인덱스 초기화) 채택 — OrderTable 인터페이스 변경 없이 증상 1 제거.

## 작업 및 산출물 상세

- 변경 대상: src/api/orderApi.ts, src/composables/useOrdersQuery.ts, src/views/OrdersView.vue
- 접근 방식:
  - orderApi.ts: `for (const updatedOrder of updated) { window.setTimeout(() => emit(updatedOrder), 900) }`
  - useOrdersQuery.ts: queryKey를 ["orders", search, status, dateRange, sort, page]로 확장
  - OrdersView.vue: `watch(() => route.query, () => { filters.value = parseRouteFilters(route.query) })` 추가 (push 없음, drawer open 시 query 보존이라 no-op). applyFilters/resetFilters/changePage에서 `selectedIndexes.value = []` 추가. onSuccess 토스트를 mutationFn 인자 command.orderIds.length 사용.
- 영향 범위: useOrderEvents의 setQueriesData는 이제 updated order를 받아 optimistic 결과와 동일 → 무해. onError rollback 로직 유지.

## 리스크 및 확인 필요

- 누락 가능성: emit이 "서버 푸시 시뮬레이션" 성격 — emit(updated)는 자기 변경 재반영이지만 optimistic 결과와 동일해 무해
- 주요 리스크: queryKey 확장으로 기존 캐시 엔트리 orphan (문제 없음), route watch 재귀 (콜백에서 push 금지로 방지)
- Open Questions: 없음
- 검증 기준: `corepack pnpm typecheck`, `corepack pnpm test:unit`, `corepack pnpm build` 통과. 증상별 시나리오: ① 필터 변경 후 선택 2건 일괄 변경 → 해당 2건만 변경, ② 변경 후 1초 대기해도 상태 유지, ③ 필터 적용→상세→뒤로가기 시 필터 UI와 목록 일치

## Review Notes

호스트 지시로 빌드/설치/테스트 미실행. 4개 코드 수정은 파일 원문 재확인으로 완료 처리. typecheck/test:unit/build는 미검증 상태로 남김.
