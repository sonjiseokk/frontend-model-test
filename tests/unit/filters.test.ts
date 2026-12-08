import { describe, expect, it } from "vitest"

import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"
import { filtersToQuery, parseRouteFilters } from "@/router/filters"

const roundTrip = (filters: OrderFilters): OrderFilters =>
  parseRouteFilters(filtersToQuery(filters))

describe("필터 라우트 직렬화 왕복", () => {
  it("기본 필터는 왕복 후에도 동일하다", () => {
    // When
    const result = roundTrip(DEFAULT_FILTERS)

    // Then
    expect(result).toEqual(DEFAULT_FILTERS)
  })

  it("모든 필드가 지정된 필터는 왕복 후에도 동일하다", () => {
    // Given
    const filters: OrderFilters = {
      search: "김",
      status: "PAID",
      dateRange: "7d",
      sort: "amount-desc",
      page: 3,
    }

    // When
    const result = roundTrip(filters)

    // Then
    expect(result).toEqual(filters)
  })

  it("빈 검색어와 ALL 상태는 쿼리에서 생략되고 파싱 시 기본값으로 복원된다", () => {
    // Given
    const filters: OrderFilters = {
      search: "",
      status: "ALL",
      dateRange: "90d",
      sort: "newest",
      page: 1,
    }

    // When
    const query = filtersToQuery(filters)

    // Then
    expect(query["search"]).toBeUndefined()
    expect(query["status"]).toBeUndefined()
    expect(parseRouteFilters(query)).toEqual(filters)
  })

  it("스키마에 맞지 않는 쿼리는 기본 필터로 대체된다", () => {
    // When
    const result = parseRouteFilters({ status: "INVALID", page: "abc" })

    // Then
    expect(result).toEqual(DEFAULT_FILTERS)
  })
})
