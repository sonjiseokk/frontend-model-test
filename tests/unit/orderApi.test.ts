import { afterEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  type OrderEvent,
  resetOrderApi,
  subscribeToOrderEvents,
} from "@/api/orderApi"
import { OrderIdSchema } from "@/domain/order"

describe("bulkUpdateOrders 지연 이벤트 페이로드", () => {
  afterEach(() => {
    vi.useRealTimers()
    resetOrderApi()
  })

  it("900ms 후 업데이트된 상태·버전 객체를 리스너에 전달한다", async () => {
    // Given
    vi.useFakeTimers()
    resetOrderApi()
    const events: OrderEvent[] = []
    subscribeToOrderEvents((event) => events.push(event))
    const orderIds = [OrderIdSchema.parse("ORD-1048")]

    // When
    const pending = bulkUpdateOrders({ orderIds, status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await pending

    // Then: 업데이트 완료 직후에는 아직 emit 되지 않는다
    expect(events).toHaveLength(0)

    await vi.advanceTimersByTimeAsync(900)

    // 그리고: 구버전(version 12, PAID)이 아닌 업데이트 결과 객체를 수신한다
    expect(events).toHaveLength(1)
    expect(events[0]?.order.id).toBe("ORD-1048")
    expect(events[0]?.order.status).toBe("SHIPPING")
    expect(events[0]?.order.version).toBe(13)
    expect(events[0]?.order.version).toBe(updated[0]?.version)
  })
})
