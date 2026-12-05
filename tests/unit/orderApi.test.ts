import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  fetchOrders,
  type OrderEvent,
  resetOrderApi,
  subscribeToOrderEvents,
} from "@/api/orderApi"
import { DEFAULT_FILTERS } from "@/domain/order"

describe("bulkUpdateOrders", () => {
  beforeEach(() => {
    resetOrderApi()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("emits the updated order with the new status and version after the event delay", async () => {
    // Given
    const events: OrderEvent[] = []
    const unsubscribe = subscribeToOrderEvents((event) => events.push(event))
    const pagePromise = fetchOrders(DEFAULT_FILTERS)
    await vi.advanceTimersByTimeAsync(180)
    const page = await pagePromise
    const target = page.items[0]
    if (target === undefined) {
      throw new Error("seed orders must not be empty")
    }

    // When
    const updatePromise = bulkUpdateOrders({ orderIds: [target.id], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await updatePromise
    vi.advanceTimersByTime(900)

    // Then
    expect(events).toHaveLength(1)
    const emitted = events[0]?.order
    expect(emitted?.id).toBe(target.id)
    expect(emitted?.status).toBe("SHIPPING")
    expect(emitted?.version).toBe(target.version + 1)
    expect(emitted).toEqual(updated[0])
    unsubscribe()
  })

  it("emits one updated order per selected id, never the pre-update snapshot", async () => {
    // Given
    const events: OrderEvent[] = []
    const unsubscribe = subscribeToOrderEvents((event) => events.push(event))
    const pagePromise = fetchOrders(DEFAULT_FILTERS)
    await vi.advanceTimersByTimeAsync(180)
    const page = await pagePromise
    const first = page.items[0]
    const second = page.items[1]
    if (first === undefined || second === undefined) {
      throw new Error("seed orders must contain at least two items")
    }

    // When
    const updatePromise = bulkUpdateOrders({
      orderIds: [first.id, second.id],
      status: "COMPLETED",
    })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await updatePromise
    vi.advanceTimersByTime(900)

    // Then
    expect(events).toHaveLength(2)
    for (const event of events) {
      const before = event.order.id === first.id ? first : second
      expect(event.order.status).toBe("COMPLETED")
      expect(event.order.version).toBe(before.version + 1)
    }
    expect(events.map((event) => event.order.id)).toEqual(updated.map((order) => order.id))
    unsubscribe()
  })
})
