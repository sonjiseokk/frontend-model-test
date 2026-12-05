import { describe, expect, it } from "vitest"

import { replaceOrder } from "@/composables/useOrderEvents"
import { type Order, OrderIdSchema, type OrdersPage } from "@/domain/order"

const orderId = OrderIdSchema.parse("ORD-0001")

const baseOrder: Order = {
  id: orderId,
  customerName: "김철수",
  status: "PAID",
  amount: 15000,
  orderedAt: "2026-01-01T09:00:00.000Z",
  channel: "자사몰",
  version: 2,
}

const page: OrdersPage = {
  items: [baseOrder],
  total: 1,
  page: 1,
  pageSize: 20,
}

describe("replaceOrder", () => {
  it("replaces the matching order when the incoming version is newer", () => {
    // Given
    const incoming: Order = { ...baseOrder, status: "SHIPPING", version: 3 }

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]?.status).toBe("SHIPPING")
    expect(result?.items[0]?.version).toBe(3)
  })

  it("keeps the existing order when the incoming version is stale", () => {
    // Given
    const stale: Order = { ...baseOrder, status: "CANCELLED", version: 1 }

    // When
    const result = replaceOrder(page, stale)

    // Then
    expect(result?.items[0]?.status).toBe("PAID")
    expect(result?.items[0]?.version).toBe(2)
  })

  it("accepts an equal version as an idempotent replay", () => {
    // Given
    const replay: Order = { ...baseOrder, version: 2 }

    // When
    const result = replaceOrder(page, replay)

    // Then
    expect(result?.items[0]?.version).toBe(2)
  })

  it("returns undefined for an undefined page", () => {
    // Given / When
    const result = replaceOrder(undefined, baseOrder)

    // Then
    expect(result).toBeUndefined()
  })
})
