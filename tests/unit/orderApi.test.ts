import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  resetOrderApi,
  subscribeToOrderEvents,
  type OrderEvent,
} from "@/api/orderApi"
import { OrderIdSchema, type OrderStatus } from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

const firstId = OrderIdSchema.parse("ORD-1048")
const secondId = OrderIdSchema.parse("ORD-1047")

describe("bulkUpdateOrders", () => {
  beforeEach(() => {
    resetOrderApi()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("emits updated orders only 900ms after the bulk update resolves", async () => {
    // Given
    const seedOrders = createSeedOrders()
    const beforeFirst = seedOrders.find((order) => order.id === firstId)
    const beforeSecond = seedOrders.find((order) => order.id === secondId)
    if (beforeFirst === undefined || beforeSecond === undefined) {
      throw new Error("시드 주문을 찾을 수 없습니다.")
    }

    const nextStatus = ["PAID", "PREPARING", "SHIPPING", "COMPLETED", "CANCELLED"].find(
      (status): status is OrderStatus =>
        status !== beforeFirst.status && status !== beforeSecond.status,
    )
    if (nextStatus === undefined) {
      throw new Error("수정 전 상태와 다른 상태를 결정하지 못했습니다.")
    }

    const events: OrderEvent[] = []
    const unsubscribe = subscribeToOrderEvents((event) => {
      events.push(event)
    })

    // When
    const updatePromise = bulkUpdateOrders({
      orderIds: [firstId, secondId],
      status: nextStatus,
    })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await updatePromise

    // Then: resolve 결과는 요청한 상태로 수정되어 있다.
    expect(updated.map((order) => order.id)).toEqual([firstId, secondId])
    expect(updated[0]?.status).toBe(nextStatus)
    expect(updated[0]?.status).not.toBe(beforeFirst.status)
    expect(updated[0]?.version).toBe(beforeFirst.version + 1)
    expect(updated[1]?.status).toBe(nextStatus)
    expect(updated[1]?.status).not.toBe(beforeSecond.status)

    // Then: 900ms가 지나기 전에는 이벤트가 발행되지 않는다.
    expect(events).toHaveLength(0)

    await vi.advanceTimersByTimeAsync(900)

    // Then: 구독자는 수정 후 값이 담긴 이벤트를 받는다.
    expect(events).toHaveLength(2)
    expect(events.map((event) => event.order.id)).toEqual([firstId, secondId])
    expect(events[0]?.order.status).toBe(nextStatus)
    expect(events[0]?.order.status).not.toBe(beforeFirst.status)
    expect(events[0]?.order.version).toBe(beforeFirst.version + 1)
    expect(events[1]?.order.status).toBe(nextStatus)
    expect(events[1]?.order.status).not.toBe(beforeSecond.status)

    // Then: 구독을 해제하면 이후 이벤트를 받지 않는다.
    unsubscribe()

    const revertPromise = bulkUpdateOrders({
      orderIds: [firstId],
      status: beforeFirst.status,
    })
    await vi.advanceTimersByTimeAsync(460)
    await revertPromise
    await vi.advanceTimersByTimeAsync(900)

    expect(events).toHaveLength(2)
  })
})
