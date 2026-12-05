import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { bulkUpdateOrders, resetOrderApi, subscribeToOrderEvents } from "@/api/orderApi"
import { OrderIdSchema, type Order } from "@/domain/order"

describe("bulkUpdateOrders", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("emits the updated order instead of the stale snapshot", async () => {
    // Given
    const emittedOrders: Order[] = []
    const unsubscribe = subscribeToOrderEvents(({ order }) => {
      emittedOrders.push(order)
    })

    // When
    const orderId = OrderIdSchema.parse("ORD-1048")
    const pendingUpdate = bulkUpdateOrders({ orderIds: [orderId], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    expect(emittedOrders).toHaveLength(0)

    const updated = await pendingUpdate
    await vi.advanceTimersByTimeAsync(900)

    // Then
    expect(updated).toHaveLength(1)
    expect(emittedOrders).toHaveLength(1)

    const emitted = emittedOrders[0]
    expect(emitted).toBeDefined()
    if (emitted === undefined) {
      throw new Error("주문 이벤트가 발행되지 않았습니다.")
    }
    expect(emitted.id).toBe("ORD-1048")
    expect(emitted.status).toBe("SHIPPING")
    expect(emitted.version).toBe(13)
    unsubscribe()
  })
})
