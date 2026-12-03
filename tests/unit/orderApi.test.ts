import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { bulkUpdateOrders, resetOrderApi, subscribeToOrderEvents } from "@/api/orderApi"
import { createSeedOrders } from "@/domain/orderData"

describe("bulkUpdateOrders 이벤트", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("900ms 뒤 수신하는 이벤트는 변경 후 상태와 version을 담는다", async () => {
    // Given
    const seed = createSeedOrders()
    const target = seed[0]
    if (target === undefined) {
      throw new Error("seed order is missing")
    }
    const received: Array<{ status: string; version: number }> = []
    const unsubscribe = subscribeToOrderEvents(({ order }) => {
      received.push({ status: order.status, version: order.version })
    })

    // When
    const result = await bulkUpdateOrders({ orderIds: [target.id], status: "SHIPPING" })
    expect(result[0]?.status).toBe("SHIPPING")
    expect(result[0]?.version).toBe(target.version + 1)

    vi.advanceTimersByTime(900)

    // Then
    expect(received).toHaveLength(1)
    expect(received[0]?.status).toBe("SHIPPING")
    expect(received[0]?.version).toBe(target.version + 1)
    unsubscribe()
  })

  it("변경 대상이 아닌 주문에 대한 이벤트는 발생하지 않는다", async () => {
    // Given
    const seed = createSeedOrders()
    const target = seed[0]
    const other = seed[1]
    if (target === undefined || other === undefined) {
      throw new Error("seed order is missing")
    }
    const receivedIds: string[] = []
    const unsubscribe = subscribeToOrderEvents(({ order }) => {
      receivedIds.push(order.id)
    })

    // When
    await bulkUpdateOrders({ orderIds: [target.id], status: "COMPLETED" })
    vi.advanceTimersByTime(900)

    // Then
    expect(receivedIds).toEqual([target.id])
    expect(receivedIds).not.toContain(other.id)
    unsubscribe()
  })
})
