import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  resetOrderApi,
  subscribeToOrderEvents,
  type OrderEvent,
} from "@/api/orderApi"
import { mergeOrderIntoPage } from "@/composables/useOrderEvents"
import { OrderIdSchema, type Order, type OrdersPage } from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

describe("bulkUpdateOrders event payload", () => {
  beforeEach(() => {
    resetOrderApi()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("emits one event with the updated order version and status after both delays", async () => {
    // Given
    const seeds = createSeedOrders()
    const target = seeds.find((order) => order.id === "ORD-1048")
    if (target === undefined) {
      throw new Error("seed fixture is missing order ORD-1048")
    }
    const receivedEvents: OrderEvent[] = []
    subscribeToOrderEvents((event) => {
      receivedEvents.push(event)
    })

    // When
    const updatePromise = bulkUpdateOrders({ orderIds: [target.id], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    await vi.advanceTimersByTimeAsync(900)
    const updatedOrders = await updatePromise

    // Then
    expect(receivedEvents).toHaveLength(1)
    const emitted = receivedEvents[0]
    if (emitted === undefined) {
      throw new Error("expected one order event to be emitted")
    }
    expect(emitted.order.id).toBe(target.id)
    expect(emitted.order.version).toBe(target.version + 1)
    expect(emitted.order.status).toBe("SHIPPING")
    expect(updatedOrders).toHaveLength(1)
    expect(updatedOrders[0]?.version).toBe(target.version + 1)
    expect(updatedOrders[0]?.status).toBe("SHIPPING")
  })
})

describe("mergeOrderIntoPage", () => {
  const buildPage = (items: readonly Order[]): OrdersPage => ({
    items,
    total: items.length,
    page: 1,
    pageSize: 8,
  })

  it("keeps the page unchanged when the incoming order has the same version", () => {
    // Given
    const [first, second] = createSeedOrders()
    if (first === undefined || second === undefined) {
      throw new Error("seed fixture requires at least two orders")
    }
    const page = buildPage([first, second])
    const sameVersionIncoming: Order = { ...first, status: "SHIPPING" }

    // When
    const result = mergeOrderIntoPage(page, sameVersionIncoming)

    // Then
    expect(result).toEqual(page)
    expect(result?.items[0]?.status).toBe(first.status)
    expect(result?.items[0]?.version).toBe(first.version)
  })

  it("keeps the page unchanged when the incoming order has an older version", () => {
    // Given
    const [first, second] = createSeedOrders()
    if (first === undefined || second === undefined) {
      throw new Error("seed fixture requires at least two orders")
    }
    const page = buildPage([first, second])
    const olderIncoming: Order = { ...first, status: "SHIPPING", version: first.version - 1 }

    // When
    const result = mergeOrderIntoPage(page, olderIncoming)

    // Then
    expect(result).toEqual(page)
    expect(result?.items[0]?.status).toBe(first.status)
  })

  it("replaces the item when the incoming order has a newer version", () => {
    // Given
    const [first, second] = createSeedOrders()
    if (first === undefined || second === undefined) {
      throw new Error("seed fixture requires at least two orders")
    }
    const page = buildPage([first, second])
    const newerIncoming: Order = { ...first, status: "SHIPPING", version: first.version + 1 }

    // When
    const result = mergeOrderIntoPage(page, newerIncoming)

    // Then
    expect(result?.items[0]).toEqual(newerIncoming)
    expect(result?.items[1]).toEqual(second)
    expect(result?.total).toBe(page.total)
    expect(result?.page).toBe(page.page)
    expect(result?.pageSize).toBe(page.pageSize)
  })

  it("keeps the page unchanged when the incoming order id is not registered", () => {
    // Given
    const [first, second] = createSeedOrders()
    if (first === undefined || second === undefined) {
      throw new Error("seed fixture requires at least two orders")
    }
    const page = buildPage([first, second])
    const unknownIncoming: Order = { ...first, id: OrderIdSchema.parse("ORD-9999") }

    // When
    const result = mergeOrderIntoPage(page, unknownIncoming)

    // Then
    expect(result).toEqual(page)
    expect(result?.items[0]).toEqual(first)
  })

  it("returns undefined when the page itself is undefined", () => {
    // Given
    const [first] = createSeedOrders()
    if (first === undefined) {
      throw new Error("seed fixture is missing its first order")
    }

    // When
    const result = mergeOrderIntoPage(undefined, first)

    // Then
    expect(result).toBeUndefined()
  })
})