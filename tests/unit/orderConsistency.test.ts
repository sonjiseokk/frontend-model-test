import { describe, expect, it } from "vitest"

import { applyOrderEvent } from "@/composables/useOrderEvents"
import type { Order, OrderFilters, OrdersPage } from "@/domain/order"
import { DEFAULT_FILTERS, OrderSchema } from "@/domain/order"
import { filtersToQuery, isSameFilters, parseRouteFilters } from "@/router/filters"

const makeOrder = (id: string, version: number, overrides: Partial<Order> = {}): Order =>
  OrderSchema.parse({
    id,
    customerName: "김철수",
    status: "PAID",
    amount: 10000,
    orderedAt: "2026-12-01T10:00:00Z",
    channel: "자사몰",
    version,
    ...overrides,
  })

describe("isSameFilters", () => {
  const base: OrderFilters = {
    search: "",
    status: "ALL",
    dateRange: "30d",
    sort: "newest",
    page: 1,
  }

  it("returns true when both filter objects are identical", () => {
    // Given
    const left: OrderFilters = { ...base }
    const right: OrderFilters = { ...base }

    // When
    const result = isSameFilters(left, right)

    // Then
    expect(result).toBe(true)
  })

  it("returns false when only search differs", () => {
    // Given
    const left: OrderFilters = { ...base }
    const right: OrderFilters = { ...base, search: "김" }

    // When
    const result = isSameFilters(left, right)

    // Then
    expect(result).toBe(false)
  })

  it("returns false when only status differs", () => {
    // Given
    const left: OrderFilters = { ...base }
    const right: OrderFilters = { ...base, status: "PAID" }

    // When
    const result = isSameFilters(left, right)

    // Then
    expect(result).toBe(false)
  })

  it("returns false when only dateRange differs", () => {
    // Given
    const left: OrderFilters = { ...base }
    const right: OrderFilters = { ...base, dateRange: "7d" }

    // When
    const result = isSameFilters(left, right)

    // Then
    expect(result).toBe(false)
  })

  it("returns false when only sort differs", () => {
    // Given
    const left: OrderFilters = { ...base }
    const right: OrderFilters = { ...base, sort: "amount-desc" }

    // When
    const result = isSameFilters(left, right)

    // Then
    expect(result).toBe(false)
  })

  it("returns false when only page differs", () => {
    // Given
    const left: OrderFilters = { ...base }
    const right: OrderFilters = { ...base, page: 2 }

    // When
    const result = isSameFilters(left, right)

    // Then
    expect(result).toBe(false)
  })

  it("keeps default filters equal after a query round-trip", () => {
    // Given
    const original: OrderFilters = { ...DEFAULT_FILTERS }

    // When
    const roundTripped = parseRouteFilters(filtersToQuery(original) as Parameters<typeof parseRouteFilters>[0])

    // Then
    expect(isSameFilters(original, roundTripped)).toBe(true)
  })

  it("keeps non-default filters equal after a query round-trip", () => {
    // Given
    const original: OrderFilters = {
      search: "김",
      status: "PAID",
      dateRange: "7d",
      sort: "amount-desc",
      page: 3,
    }

    // When
    const roundTripped = parseRouteFilters(filtersToQuery(original) as Parameters<typeof parseRouteFilters>[0])

    // Then
    expect(isSameFilters(original, roundTripped)).toBe(true)
  })
})

describe("applyOrderEvent", () => {
  const makePage = (): OrdersPage => ({
    items: [makeOrder("ORD-1001", 13), makeOrder("ORD-1002", 7)],
    total: 42,
    page: 2,
    pageSize: 20,
  })

  it("keeps the existing item when the incoming event is stale", () => {
    // Given
    const page = makePage()
    const incoming = makeOrder("ORD-1001", 12, { customerName: "박영희" })

    // When
    const result = applyOrderEvent(page, incoming)

    // Then
    expect(result).toBe(page)
    expect(result?.items[0]?.version).toBe(13)
    expect(result?.items[0]?.customerName).toBe("김철수")
  })

  it("replaces only the matching item when the incoming event has a higher version", () => {
    // Given
    const page: OrdersPage = {
      items: [makeOrder("ORD-1001", 12), makeOrder("ORD-1002", 7)],
      total: 42,
      page: 2,
      pageSize: 20,
    }
    const incoming = makeOrder("ORD-1001", 13, { customerName: "박영희", status: "SHIPPING" })

    // When
    const result = applyOrderEvent(page, incoming)

    // Then
    expect(result).not.toBe(page)
    expect(result?.items).toHaveLength(2)
    expect(result?.items[0]?.id).toBe("ORD-1001")
    expect(result?.items[0]?.version).toBe(13)
    expect(result?.items[0]?.customerName).toBe("박영희")
    expect(result?.items[0]?.status).toBe("SHIPPING")
    expect(result?.items[1]?.id).toBe("ORD-1002")
    expect(result?.items[1]?.version).toBe(7)
    expect(result?.items[1]?.customerName).toBe("김철수")
  })

  it("ignores the incoming event when its version equals the existing version", () => {
    // Given
    const page: OrdersPage = {
      items: [makeOrder("ORD-1001", 12), makeOrder("ORD-1002", 7)],
      total: 42,
      page: 2,
      pageSize: 20,
    }
    const incoming = makeOrder("ORD-1001", 12, { customerName: "박영희" })

    // When
    const result = applyOrderEvent(page, incoming)

    // Then
    expect(result).toBe(page)
    expect(result?.items[0]?.version).toBe(12)
    expect(result?.items[0]?.customerName).toBe("김철수")
  })

  it("appends the incoming order when its id is not in the page", () => {
    // Given
    const page = makePage()
    const incoming = makeOrder("ORD-9999", 1, { customerName: "이민준" })

    // When
    const result = applyOrderEvent(page, incoming)

    // Then
    expect(result).not.toBe(page)
    expect(result?.items).toHaveLength(3)
    expect(result?.items[0]?.id).toBe("ORD-1001")
    expect(result?.items[1]?.id).toBe("ORD-1002")
    expect(result?.items[2]?.id).toBe("ORD-9999")
    expect(result?.items[2]?.customerName).toBe("이민준")
  })

  it("returns undefined when the current page is undefined", () => {
    // Given
    const incoming = makeOrder("ORD-1001", 1)

    // When
    const result = applyOrderEvent(undefined, incoming)

    // Then
    expect(result).toBeUndefined()
  })

  it("preserves total, page and pageSize when an item is replaced", () => {
    // Given
    const page: OrdersPage = {
      items: [makeOrder("ORD-1001", 12), makeOrder("ORD-1002", 7)],
      total: 42,
      page: 2,
      pageSize: 20,
    }
    const incoming = makeOrder("ORD-1001", 13)

    // When
    const result = applyOrderEvent(page, incoming)

    // Then
    expect(result?.total).toBe(42)
    expect(result?.page).toBe(2)
    expect(result?.pageSize).toBe(20)
    expect(result?.items[0]?.version).toBe(13)
  })
})
