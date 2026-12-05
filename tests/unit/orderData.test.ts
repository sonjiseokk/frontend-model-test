import { describe, expect, it } from "vitest"

import type { Order, OrderFilters, OrdersPage } from "@/domain/order"
import { createSeedOrders, filterOrders, replaceOrder } from "@/domain/orderData"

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

describe("replaceOrder", () => {
  const firstOrderOf = (orders: readonly Order[]): Order => {
    const order = orders[0]
    if (order === undefined) {
      throw new Error("시드 주문이 비어 있습니다.")
    }
    return order
  }

  const pageOf = (): OrdersPage =>
    filterOrders(createSeedOrders(), {
      search: "",
      status: "ALL",
      dateRange: "90d",
      sort: "newest",
      page: 1,
    })

  it("replaces the matching order with the incoming event", () => {
    // Given
    const page = pageOf()
    const current = firstOrderOf(page.items)
    const incoming: Order = { ...current, status: "SHIPPING", version: current.version + 1 }

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items.find((order) => order.id === current.id)).toEqual(incoming)
    expect(result?.total).toBe(page.total)
    expect(result?.page).toBe(page.page)
  })

  it("keeps the current order when the incoming event is older", () => {
    // Given
    const page = pageOf()
    const current = firstOrderOf(page.items)
    const incoming: Order = { ...current, version: current.version - 1 }

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items.find((order) => order.id === current.id)).toBe(current)
  })

  it("replaces the matching order when versions are equal", () => {
    // Given
    const page = pageOf()
    const current = firstOrderOf(page.items)
    const incoming: Order = { ...current, status: "CANCELLED", version: current.version }

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items.find((order) => order.id === current.id)).toEqual(incoming)
  })

  it("returns undefined when there is no cached page", () => {
    // Given
    const incoming = firstOrderOf(createSeedOrders())

    // When
    const result = replaceOrder(undefined, incoming)

    // Then
    expect(result).toBeUndefined()
  })
})
