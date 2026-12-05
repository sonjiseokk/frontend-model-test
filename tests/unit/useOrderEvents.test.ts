import { describe, expect, it } from "vitest"

import { replaceOrder } from "@/composables/useOrderEvents"
import { type Order, type OrderId, OrderIdSchema, type OrdersPage } from "@/domain/order"

const createOrder = (id: OrderId, version: number): Order => ({
  id,
  customerName: "테스트 고객",
  status: "PAID",
  amount: 10000,
  orderedAt: "2026-01-01T09:00:00.000Z",
  channel: "자사몰",
  version,
})

const createPage = (orders: readonly Order[]): OrdersPage => ({
  items: orders,
  total: orders.length,
  page: 1,
  pageSize: 20,
})

describe("replaceOrder", () => {
  it("returns undefined when there is no cached page", () => {
    // Given
    const incoming = createOrder(OrderIdSchema.parse("ORD-0001"), 2)

    // When
    const result = replaceOrder(undefined, incoming)

    // Then
    expect(result).toBeUndefined()
  })

  it("returns the original page when the incoming order is not listed", () => {
    // Given
    const listed = createOrder(OrderIdSchema.parse("ORD-0001"), 2)
    const incoming = createOrder(OrderIdSchema.parse("ORD-9999"), 2)
    const page = createPage([listed])

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result).toBe(page)
  })

  it("ignores stale events whose version is older than the cached order", () => {
    // Given
    const listed = createOrder(OrderIdSchema.parse("ORD-0001"), 3)
    const stale = createOrder(OrderIdSchema.parse("ORD-0001"), 2)
    const page = createPage([listed])

    // When
    const result = replaceOrder(page, stale)

    // Then
    expect(result).toBe(page)
    expect(result?.items[0]?.version).toBe(3)
  })

  it("applies events with the same or newer version", () => {
    // Given
    const listed = createOrder(OrderIdSchema.parse("ORD-0001"), 2)
    const updated: Order = {
      ...createOrder(OrderIdSchema.parse("ORD-0001"), 3),
      status: "SHIPPING",
    }
    const page = createPage([listed])

    // When
    const result = replaceOrder(page, updated)

    // Then
    expect(result).not.toBe(page)
    expect(result?.items[0]).toEqual(updated)
  })
})
