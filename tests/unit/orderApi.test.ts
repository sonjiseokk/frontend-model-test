import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { bulkUpdateOrders, resetOrderApi, subscribeToOrderEvents } from "@/api/orderApi"
import type { Order, OrderId, OrderStatus } from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

describe("bulkUpdateOrders 지연 이벤트", () => {
  beforeEach(() => {
    resetOrderApi()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("900ms 후 변경 후 주문(status=명령값, version=원본+1)을 emit한다", async () => {
    // Given
    const seedOrders = createSeedOrders()
    const targetIds: OrderId[] = seedOrders.slice(0, 3).map((order) => order.id)
    const nextStatus: OrderStatus = "COMPLETED"

    const emitted: Order[] = []
    const unsubscribe = subscribeToOrderEvents((event) => {
      emitted.push(event.order)
    })

    // When
    const promise = bulkUpdateOrders({ orderIds: targetIds, status: nextStatus })
    await vi.advanceTimersByTimeAsync(460)
    const result = await promise

    // Then - 900ms 지연 동안에는 이벤트가 emit되지 않는다
    expect(emitted).toHaveLength(0)

    // When - 900ms 경과
    await vi.advanceTimersByTimeAsync(900)

    // Then - emit된 주문은 변경 후 상태다
    expect(emitted).toHaveLength(targetIds.length)
    for (const order of emitted) {
      const seed = seedOrders.find((candidate) => candidate.id === order.id)
      expect(seed).toBeDefined()
      expect(targetIds.includes(order.id)).toBe(true)
      expect(order.status).toBe(nextStatus)
      expect(order.version).toBe((seed?.version ?? 0) + 1)
    }

    // Then - emit된 주문은 반환된 변경 후 객체와 동일하다
    const emittedById = new Map(emitted.map((order) => [order.id, order]))
    for (const updatedOrder of result) {
      expect(emittedById.get(updatedOrder.id)).toEqual(updatedOrder)
    }

    unsubscribe()
  })
})
