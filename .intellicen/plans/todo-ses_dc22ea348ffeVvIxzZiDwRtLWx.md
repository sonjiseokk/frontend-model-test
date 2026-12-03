# Session Todo Plan

- Session: `ses_dc22ea348ffeVvIxzZiDwRtLWx`
- Updated: 2026-12-03T22:03:34.597Z
- Source: runtime todo mirror

## Todos

- [x] (completed, medium) orderApi.ts bulkUpdateOrders의 stale emit 수정 (emit(staleOrder) → emit(updatedOrder))
- [x] (completed, medium) useOrdersQuery.ts queryKey에 status/dateRange/sort 추가
- [x] (completed, medium) OrdersView.vue route.query → filters 단방향 watch 추가 (push 없음, 동일 값 skip)
- [x] (completed, medium) OrdersView.vue 필터/페이지 변경 시 선택 초기화 + onSuccess 토스트를 command.orderIds.length 기반 수정
- [ ] (in_progress, medium) typecheck + unit test + build 검증
