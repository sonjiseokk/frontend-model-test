import { describe, expect, it } from "vitest"

import { ordersQueryKey } from "@/composables/useOrdersQuery"
import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"
import { filtersToQuery, parseRouteFilters, sameFilters } from "@/router/filters"

describe("필터 라우트 쿼리 왕복", () => {
  it("기본 필터는 filtersToQuery → parseRouteFilters 왕복 후 동일하다", () => {
    expect(parseRouteFilters(filtersToQuery(DEFAULT_FILTERS))).toEqual(DEFAULT_FILTERS)
  })

  it("비기본 필터는 filtersToQuery → parseRouteFilters 왕복 후 동일하다", () => {
    const filters: OrderFilters = {
      search: "키보드",
      status: "SHIPPING",
      dateRange: "7d",
      sort: "amount-desc",
      page: 3,
    }

    expect(parseRouteFilters(filtersToQuery(filters))).toEqual(filters)
  })

  it("무효한 쿼리는 DEFAULT_FILTERS로 파싱된다", () => {
    expect(parseRouteFilters({ status: "UNKNOWN" })).toEqual(DEFAULT_FILTERS)
    expect(parseRouteFilters({ page: "0" })).toEqual(DEFAULT_FILTERS)
  })
})

describe("주문 목록 queryKey 빌더", () => {
  it("queryKey는 6요소 튜플이고 첫 요소는 'orders'다", () => {
    const queryKey = ordersQueryKey(DEFAULT_FILTERS)

    expect(queryKey).toHaveLength(6)
    expect(queryKey[0]).toBe("orders")
    expect(queryKey).toEqual(["orders", "", "ALL", "30d", "newest", 1])
  })

  it("queryKey는 status/dateRange/sort 변경을 반영한다", () => {
    const base = ordersQueryKey(DEFAULT_FILTERS)

    expect(ordersQueryKey({ ...DEFAULT_FILTERS, status: "PAID" })).not.toEqual(base)
    expect(ordersQueryKey({ ...DEFAULT_FILTERS, dateRange: "90d" })).not.toEqual(base)
    expect(ordersQueryKey({ ...DEFAULT_FILTERS, sort: "amount-desc" })).not.toEqual(base)
  })
})

describe("sameFilters", () => {
  it("모든 필드가 동일하면 true를 반환한다", () => {
    const a: OrderFilters = { ...DEFAULT_FILTERS }
    const b: OrderFilters = { ...DEFAULT_FILTERS }

    expect(sameFilters(a, b)).toBe(true)
  })

  it("search가 다르면 false를 반환한다", () => {
    const a: OrderFilters = { ...DEFAULT_FILTERS }
    const b: OrderFilters = { ...DEFAULT_FILTERS, search: "키보드" }

    expect(sameFilters(a, b)).toBe(false)
  })

  it("status가 다르면 false를 반환한다", () => {
    const a: OrderFilters = { ...DEFAULT_FILTERS }
    const b: OrderFilters = { ...DEFAULT_FILTERS, status: "SHIPPING" }

    expect(sameFilters(a, b)).toBe(false)
  })

  it("dateRange가 다르면 false를 반환한다", () => {
    const a: OrderFilters = { ...DEFAULT_FILTERS }
    const b: OrderFilters = { ...DEFAULT_FILTERS, dateRange: "7d" }

    expect(sameFilters(a, b)).toBe(false)
  })

  it("sort가 다르면 false를 반환한다", () => {
    const a: OrderFilters = { ...DEFAULT_FILTERS }
    const b: OrderFilters = { ...DEFAULT_FILTERS, sort: "amount-desc" }

    expect(sameFilters(a, b)).toBe(false)
  })

  it("page가 다르면 false를 반환한다", () => {
    const a: OrderFilters = { ...DEFAULT_FILTERS }
    const b: OrderFilters = { ...DEFAULT_FILTERS, page: 2 }

    expect(sameFilters(a, b)).toBe(false)
  })
})
