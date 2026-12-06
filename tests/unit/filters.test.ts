import { describe, expect, it } from "vitest"
import type { LocationQuery } from "vue-router"

import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"
import { filtersToQuery, parseRouteFilters } from "@/router/filters"

describe("parseRouteFilters / filtersToQuery", () => {
  it("round-trips non-default filters through the route query", () => {
    // Given
    const filters: OrderFilters = {
      search: "김",
      status: "PAID",
      dateRange: "7d",
      sort: "amount-desc",
      page: 2,
    }

    // When
    const parsed = parseRouteFilters(filtersToQuery(filters) as unknown as LocationQuery)

    // Then
    expect(parsed).toEqual(filters)
  })

  it("parses an empty query into the default filters", () => {
    expect(parseRouteFilters({})).toEqual(DEFAULT_FILTERS)
  })

  it("falls back to the default filters when any value is invalid", () => {
    const parsed = parseRouteFilters({ status: "NOT_A_STATUS" })
    expect(parsed).toEqual(DEFAULT_FILTERS)
  })
})
