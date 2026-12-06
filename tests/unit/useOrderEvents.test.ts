import { describe, expect, it } from "vitest"

import { replaceOrder } from "@/composables/useOrderEvents"
import { type Order, OrderIdSchema, type OrdersPage } from "@/domain/order"

const makeOrder = (id: string, version: number, status: Order["status"] = "PAID"): Order => ({
  id: OrderIdSchema.parse(id),
  customerName: "김고객",
  status,
  amount: 10_000,
  orderedAt: "2026-12-01T10:00:00.000Z",
  channel: "자사몰",
  version,
})

const makePage = (...items: Order[]): OrdersPage => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 10,
})

describe("replaceOrder", () => {
  it("replaces the matching order when the incoming event has a newer version", () => {
    // Given
    const first = makeOrder("ORD-0001", 1, "PAID")
    const second = makeOrder("ORD-0002", 1, "SHIPPING")
    const page = makePage(first, second)
    const incoming = makeOrder("ORD-0001", 2, "COMPLETED")

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]).toBe(incoming)
    expect(result?.items[1]).toBe(second)
  })

  it("keeps the cached order when the incoming event has an older version", () => {
    // Given
    const current = makeOrder("ORD-0001", 2, "COMPLETED")
    const page = makePage(current)
    const stale = makeOrder("ORD-0001", 1, "PAID")

    // When
    const result = replaceOrder(page, stale)

    // Then
    expect(result?.items[0]).toBe(current)
  })

  it("keeps the cached order when the incoming event has the same version", () => {
    // Given
    const current = makeOrder("ORD-0001", 2, "COMPLETED")
    const page = makePage(current)
    const sameVersion = makeOrder("ORD-0001", 2, "SHIPPING")

    // When
    const result = replaceOrder(page, sameVersion)

    // Then
    expect(result?.items[0]).toBe(current)
  })

  it("leaves all orders unchanged when the incoming order id is not in the page", () => {
    // Given
    const first = makeOrder("ORD-0001", 1, "PAID")
    const page = makePage(first)
    const foreign = makeOrder("ORD-9999", 3, "CANCELLED")

    // When
    const result = replaceOrder(page, foreign)

    // Then
    expect(result?.items).toHaveLength(1)
    expect(result?.items[0]).toBe(first)
  })

  it("returns undefined when there is no cached page", () => {
    // Given
    const incoming = makeOrder("ORD-0001", 1, "PAID")

    // When
    const result = replaceOrder(undefined, incoming)

    // Then
    expect(result).toBeUndefined()
  })
})
