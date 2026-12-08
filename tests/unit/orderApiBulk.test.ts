import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  resetOrderApi,
  subscribeToOrderEvents,
  type OrderEvent,
} from "@/api/orderApi"
import type { OrderId } from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

describe("bulkUpdateOrders event emission", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    resetOrderApi()
    vi.useRealTimers()
  })

  it("emits updated orders with incremented version and requested status after the delay", async () => {
    // Given
    const seeds = createSeedOrders()
    const targetIds: readonly OrderId[] = [seeds[0]!.id, seeds[1]!.id]
    const received: OrderEvent[] = []
    const unsubscribe = subscribeToOrderEvents((event) => {
      received.push(event)
    })

    // When
    const pending = bulkUpdateOrders({ orderIds: targetIds, status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await pending
    await vi.advanceTimersByTimeAsync(900)

    // Then
    expect(updated).toHaveLength(2)
    expect(received).toHaveLength(2)
    for (const event of received) {
      const original = seeds.find((seed) => seed.id === event.order.id)
      expect(original).toBeDefined()
      expect(event.order.version).toBe((original as (typeof seeds)[number]).version + 1)
      expect(event.order.status).toBe("SHIPPING")
    }
    unsubscribe()
  })

  it("does not emit any event before the 900ms delay elapses", async () => {
    // Given
    const seeds = createSeedOrders()
    const targetIds: readonly OrderId[] = [seeds[0]!.id]
    const received: OrderEvent[] = []
    const unsubscribe = subscribeToOrderEvents((event) => {
      received.push(event)
    })

    // When
    const pending = bulkUpdateOrders({ orderIds: targetIds, status: "COMPLETED" })
    await vi.advanceTimersByTimeAsync(460)
    await pending
    await vi.advanceTimersByTimeAsync(899)

    // Then
    expect(received).toHaveLength(0)

    // When
    await vi.advanceTimersByTimeAsync(1)

    // Then
    expect(received).toHaveLength(1)
    expect(received[0]?.order.status).toBe("COMPLETED")
    unsubscribe()
  })
})