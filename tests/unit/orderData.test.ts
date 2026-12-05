import { describe, expect, it } from "vitest"

import { type Order, type OrderFilters, OrderSchema, type OrdersPage } from "@/domain/order"
import { createSeedOrders, filterOrders, mergeIncomingOrder } from "@/domain/orderData"

describe("filterOrders", () => {
  it("returns only matching paid orders when search and status are combined", () => {
    // Given
    const filters: OrderFilters = {
      search: "김",
      status: "PAID",
      dateRange: "90d",
      sort: "newest",
      page: 1,
    }

    // When
    const result = filterOrders(createSeedOrders(), filters)

    // Then
    expect(result.items.length).toBeGreaterThan(0)
    expect(result.items.every((order) => order.customerName.includes("김"))).toBe(true)
    expect(result.items.every((order) => order.status === "PAID")).toBe(true)
  })

  it("sorts by amount and returns the requested page", () => {
    // Given
    const filters: OrderFilters = {
      search: "",
      status: "ALL",
      dateRange: "90d",
      sort: "amount-desc",
      page: 2,
    }

    // When
    const result = filterOrders(createSeedOrders(), filters, 5)

    // Then
    expect(result.page).toBe(2)
    expect(result.items).toHaveLength(5)
    expect(result.items[0]?.amount).toBeGreaterThanOrEqual(result.items[1]?.amount ?? 0)
  })
})

describe("mergeIncomingOrder", () => {
  const makeOrder = (id: string, version: number, status: Order["status"] = "PAID"): Order =>
    OrderSchema.parse({
      id,
      customerName: "김민수",
      status,
      amount: 10_000,
      orderedAt: "2026-06-01T09:00:00.000Z",
      channel: "자사몰",
      version,
    })

  const makePage = (...orders: readonly Order[]): OrdersPage => ({
    items: orders,
    total: orders.length,
    page: 1,
    pageSize: orders.length,
  })

  it("keeps the existing order when the incoming order has an older version", () => {
    // Given
    const existing = makeOrder("ORD-1048", 12)
    const stale = makeOrder("ORD-1048", 11, "SHIPPING")
    const page = makePage(existing)

    // When
    const result = mergeIncomingOrder(page, stale)

    // Then
    expect(result?.items[0]).toEqual(existing)
  })

  it("replaces the order when the incoming order has a newer version", () => {
    // Given
    const existing = makeOrder("ORD-1048", 12)
    const newer = makeOrder("ORD-1048", 13, "SHIPPING")
    const page = makePage(existing)

    // When
    const result = mergeIncomingOrder(page, newer)

    // Then
    expect(result?.items[0]).toEqual(newer)
  })

  it("keeps the existing order when versions are equal (duplicate or delayed event)", () => {
    // Given: 백엔드는 모든 상태 변경 시 version을 bump하므로 동일 version은 중복/지연 이벤트다.
    const existing = makeOrder("ORD-1048", 12)
    const duplicate = makeOrder("ORD-1048", 12, "SHIPPING")
    const page = makePage(existing)

    // When
    const result = mergeIncomingOrder(page, duplicate)

    // Then
    expect(result?.items[0]).toEqual(existing)
  })

  it("leaves other orders untouched and returns undefined for an undefined page", () => {
    // Given
    const existing = makeOrder("ORD-1048", 12)
    const other = makeOrder("ORD-1047", 12)
    const incoming = makeOrder("ORD-1047", 13, "SHIPPING")
    const page = makePage(existing, other)

    // When
    const result = mergeIncomingOrder(page, incoming)
    const undefinedResult = mergeIncomingOrder(undefined, incoming)

    // Then
    expect(result?.items[0]).toEqual(existing)
    expect(result?.items[1]).toEqual(incoming)
    expect(undefinedResult).toBeUndefined()
  })
})
