import { describe, expect, it } from "vitest"
import type { LocationQuery, LocationQueryRaw } from "vue-router"

import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"
import { filtersToQuery, parseRouteFilters } from "@/router/filters"

const toLocationQuery = (raw: LocationQueryRaw): LocationQuery => {
  const query: LocationQuery = {}
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      query[key] = value
    }
  }
  return query
}

describe("parseRouteFilters", () => {
  it("keeps valid filters and falls back only the page when page is not numeric", () => {
    // Given
    const query = {
      page: "abc",
      search: "김",
      status: "PAID",
      range: "7d",
      sort: "amount-desc",
    }

    // When
    const filters = parseRouteFilters(query)

    // Then
    expect(filters).toEqual({
      search: "김",
      status: "PAID",
      dateRange: "7d",
      sort: "amount-desc",
      page: 1,
    })
  })

  it("clamps non-positive page values to the default page", () => {
    // Given
    const baseQuery = { search: "김", status: "PAID", range: "7d", sort: "newest" }

    // When
    const zeroPage = parseRouteFilters({ ...baseQuery, page: "0" })
    const negativePage = parseRouteFilters({ ...baseQuery, page: "-1" })

    // Then
    expect(zeroPage).toEqual({
      search: "김",
      status: "PAID",
      dateRange: "7d",
      sort: "newest",
      page: 1,
    })
    expect(negativePage.page).toBe(1)
  })

  it("parses a valid page number as-is", () => {
    // Given
    const filters = parseRouteFilters({
      page: "2",
      search: "",
      status: "ALL",
      range: "30d",
      sort: "newest",
    })

    // Then
    expect(filters.page).toBe(2)
  })

  it("falls back to the default filters when the status violates the schema", () => {
    // When
    const filters = parseRouteFilters({ status: "WEIRD", page: "3" })

    // Then
    expect(filters).toEqual(DEFAULT_FILTERS)
  })

  it("round-trips filters through the query representation", () => {
    // Given
    const filters: OrderFilters = {
      search: "김민수",
      status: "PAID",
      dateRange: "7d",
      sort: "amount-desc",
      page: 3,
    }

    // When
    const parsed = parseRouteFilters(toLocationQuery(filtersToQuery(filters)))

    // Then
    expect(parsed).toEqual(filters)
  })
})

describe("filtersToQuery", () => {
  it("omits empty search and ALL status and serializes the page as a string", () => {
    // Given
    const filters: OrderFilters = {
      search: "",
      status: "ALL",
      dateRange: "30d",
      sort: "newest",
      page: 3,
    }

    // When
    const query = filtersToQuery(filters)

    // Then
    expect(query).toEqual({
      search: undefined,
      status: undefined,
      range: "30d",
      sort: "newest",
      page: "3",
    })
  })
})
