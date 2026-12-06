import { describe, expect, it } from "vitest"

import { buildOrdersQueryKey } from "@/composables/useOrdersQuery"
import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"

const BASE: OrderFilters = { ...DEFAULT_FILTERS }

describe("buildOrdersQueryKey", () => {
  it("returns the same key for identical filters", () => {
    expect(buildOrdersQueryKey(BASE)).toEqual(buildOrdersQueryKey({ ...BASE }))
  })

  it("returns a different key when search changes", () => {
    expect(buildOrdersQueryKey({ ...BASE, search: "김" })).not.toEqual(buildOrdersQueryKey(BASE))
  })

  it("returns a different key when status changes", () => {
    expect(buildOrdersQueryKey({ ...BASE, status: "PAID" })).not.toEqual(buildOrdersQueryKey(BASE))
  })

  it("returns a different key when dateRange changes", () => {
    expect(buildOrdersQueryKey({ ...BASE, dateRange: "7d" })).not.toEqual(buildOrdersQueryKey(BASE))
  })

  it("returns a different key when sort changes", () => {
    expect(buildOrdersQueryKey({ ...BASE, sort: "amount-desc" })).not.toEqual(
      buildOrdersQueryKey(BASE),
    )
  })

  it("returns a different key when page changes", () => {
    expect(buildOrdersQueryKey({ ...BASE, page: 2 })).not.toEqual(buildOrdersQueryKey(BASE))
  })
})
