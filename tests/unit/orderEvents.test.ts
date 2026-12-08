import { describe, expect, it } from "vitest"

import { replaceOrder } from "@/composables/useOrderEvents"
import type { Order, OrdersPage } from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

const makePage = (orders: readonly Order[]): OrdersPage => ({
  items: orders,
  total: orders.length,
  page: 1,
  pageSize: 8,
})

describe("replaceOrder", () => {
  it("returns undefined when the cached page is undefined", () => {
    // Given
    const incoming = createSeedOrders()[0] as Order

    // When
    const result = replaceOrder(undefined, incoming)

    // Then
    expect(result).toBeUndefined()
  })

  it("replaces the cached order when the incoming version is newer", () => {
    // Given
    const cached = createSeedOrders()[0]!
    const incoming: Order = { ...cached, status: "SHIPPING", version: cached.version + 1 }
    const page = makePage([cached])

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]).toEqual(incoming)
    expect(result?.items[0]?.version).toBe(cached.version + 1)
  })

  it("keeps the cached order when the incoming version is older", () => {
    // Given
    const cached = createSeedOrders()[0]!
    const stale: Order = { ...cached, status: "CANCELLED", version: cached.version - 1 }
    const page = makePage([cached])

    // When
    const result = replaceOrder(page, stale)

    // Then
    expect(result?.items[0]).toEqual(cached)
    expect(result?.items[0]?.status).toBe(cached.status)
  })

  it("keeps the cached item when the incoming order has a different id", () => {
    // Given
    const seeds = createSeedOrders()
    const first = seeds[0]!
    const second = seeds[1]!
    const page = makePage([first])

    // When
    const result = replaceOrder(page, second)

    // Then
    expect(result?.items[0]).toEqual(first)
  })
})