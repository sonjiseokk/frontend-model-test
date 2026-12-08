import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  fetchOrders,
  type OrderEvent,
  resetOrderApi,
  subscribeToOrderEvents,
} from "@/api/orderApi"
import { DEFAULT_FILTERS, OrderIdSchema } from "@/domain/order"

describe("bulkUpdateOrders", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("브로드캐스트는 변경 전 스냅샷이 아니라 업데이트된 주문을 담는다", async () => {
    // Given
    const events: OrderEvent[] = []
    subscribeToOrderEvents((event) => {
      events.push(event)
    })
    const orderId = OrderIdSchema.parse("ORD-1048") // 시드: PAID, version 12

    // When
    const pending = bulkUpdateOrders({ orderIds: [orderId], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(500)
    const updated = await pending

    // Then
    expect(updated[0]?.status).toBe("SHIPPING")
    expect(updated[0]?.version).toBe(13)

    await vi.advanceTimersByTimeAsync(900)

    expect(events).toHaveLength(1)
    expect(events[0]?.order.id).toBe(orderId)
    expect(events[0]?.order.status).toBe("SHIPPING")
    expect(events[0]?.order.version).toBe(13)
  })

  it("선택한 주문만 상태를 변경하고 나머지는 그대로 둔다", async () => {
    // Given
    const selectedOrderId = OrderIdSchema.parse("ORD-1048")
    const untouchedOrderId = OrderIdSchema.parse("ORD-1047")

    // When
    const pending = bulkUpdateOrders({ orderIds: [selectedOrderId], status: "COMPLETED" })
    await vi.advanceTimersByTimeAsync(500)
    await pending
    await vi.advanceTimersByTimeAsync(900)

    const refetch = fetchOrders(DEFAULT_FILTERS)
    await vi.advanceTimersByTimeAsync(300)
    const page = await refetch

    // Then
    const selected = page.items.find((order) => order.id === selectedOrderId)
    const untouched = page.items.find((order) => order.id === untouchedOrderId)
    expect(selected?.status).toBe("COMPLETED")
    expect(selected?.version).toBe(13)
    expect(untouched?.status).toBe("PREPARING")
    expect(untouched?.version).toBe(12)
  })
})