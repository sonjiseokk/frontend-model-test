import { describe, expect, it } from "vitest"

import type { OrderFilters } from "@/domain/order"
import { createSeedOrders, filterOrders } from "@/domain/orderData"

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
