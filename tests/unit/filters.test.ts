import { describe, expect, it } from "vitest"
import type { LocationQuery } from "vue-router"

import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"
import { filtersToQuery, parseRouteFilters } from "@/router/filters"

describe("parseRouteFilters(filtersToQuery(filters)) round trip", () => {
  const cases: readonly OrderFilters[] = [
    DEFAULT_FILTERS,
    { search: "김", status: "PAID", dateRange: "7d", sort: "amount-desc", page: 3 },
    { search: "", status: "ALL", dateRange: "90d", sort: "newest", page: 1 },
  ]

  it.each(cases)("preserves %j", (filters) => {
    // When
    const restored = parseRouteFilters(filtersToQuery(filters) as LocationQuery)

    // Then
    expect(restored).toEqual(filters)
  })
})
