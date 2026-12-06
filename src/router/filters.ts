import type { LocationQuery, LocationQueryRaw } from "vue-router"

import { DEFAULT_FILTERS, type OrderFilters, OrderFiltersSchema } from "@/domain/order"

const firstQueryValue = (value: LocationQuery[string] | undefined): string | undefined => {
  if (typeof value === "string") {
    return value
  }
  if (Array.isArray(value)) {
    return value.find((entry): entry is string => typeof entry === "string")
  }
  return undefined
}

export const parseRouteFilters = (query: LocationQuery): OrderFilters => {
  const parsed = OrderFiltersSchema.safeParse({
    search: firstQueryValue(query["search"]) ?? DEFAULT_FILTERS.search,
    status: firstQueryValue(query["status"]) ?? DEFAULT_FILTERS.status,
    dateRange: firstQueryValue(query["range"]) ?? DEFAULT_FILTERS.dateRange,
    sort: firstQueryValue(query["sort"]) ?? DEFAULT_FILTERS.sort,
    page: Number(firstQueryValue(query["page"]) ?? DEFAULT_FILTERS.page),
  })

  return parsed.success ? parsed.data : DEFAULT_FILTERS
}

export const filtersToQuery = (filters: OrderFilters): LocationQueryRaw => ({
  search: filters.search || undefined,
  status: filters.status === "ALL" ? undefined : filters.status,
  range: filters.dateRange,
  sort: filters.sort,
  page: String(filters.page),
})

export const isSameFilters = (left: OrderFilters, right: OrderFilters): boolean =>
  left.search === right.search &&
  left.status === right.status &&
  left.dateRange === right.dateRange &&
  left.sort === right.sort &&
  left.page === right.page
