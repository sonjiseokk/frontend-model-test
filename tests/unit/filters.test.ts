import type { LocationQuery } from "vue-router"
import { describe, expect, it } from "vitest"

import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"
import { filtersToQuery, parseRouteFilters } from "@/router/filters"

// filtersToQuery는 LocationQueryRaw(undefined 허용)를 반환한다.
// undefined 값은 parseRouteFilters가 기본값으로 폴백하므로 왕복 의미론에는 영향이 없고,
// 타입상 LocationQuery 인자로 넘기기만 하면 된다(LocationQuery → LocationQueryRaw는 가능하므로 캐시 허용).
const toQuery = (filters: OrderFilters): LocationQuery => filtersToQuery(filters) as LocationQuery

describe("parseRouteFilters / filtersToQuery", () => {
  it("비기본값 필터는 쿼리로 내보내고 다시 파싱하면 동일하다", () => {
    // Given
    const filters: OrderFilters = {
      search: "김",
      status: "PAID",
      dateRange: "7d",
      sort: "amount-desc",
      page: 3,
    }

    // When
    const roundTripped = parseRouteFilters(toQuery(filters))

    // Then
    expect(roundTripped).toEqual(filters)
  })

  it("기본값은 쿼리에서 생략되고 파싱 시 기본값으로 복원된다", () => {
    // Given
    const query = toQuery(DEFAULT_FILTERS)

    // When
    const parsed = parseRouteFilters(query)

    // Then — search ""와 status ALL은 쿼리에서 제외된다
    expect(query["search"]).toBeUndefined()
    expect(query["status"]).toBeUndefined()
    expect(parsed).toEqual(DEFAULT_FILTERS)
  })

  it("배열 쿼리값은 첫 번째 문자열 값을 사용한다", () => {
    // When
    const parsed = parseRouteFilters({ status: ["SHIPPING", "PAID"], page: ["2", "5"] })

    // Then
    expect(parsed.status).toBe("SHIPPING")
    expect(parsed.page).toBe(2)
  })

  it("스키마를 위반하는 쿼리값은 DEFAULT_FILTERS로 폴백한다", () => {
    // When
    const parsed = parseRouteFilters({ status: "INVALID", page: "abc" })

    // Then
    expect(parsed).toEqual(DEFAULT_FILTERS)
  })
})