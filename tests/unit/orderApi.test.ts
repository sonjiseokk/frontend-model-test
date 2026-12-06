import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  type BulkUpdateCommand,
  bulkUpdateOrders,
  type OrderEvent,
  resetOrderApi,
  subscribeToOrderEvents,
} from "@/api/orderApi"
import { createSeedOrders } from "@/domain/orderData"

describe("bulkUpdateOrders", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("emits the updated order (not the stale pre-update order) after the delayed event", async () => {
    // Given
    const events: OrderEvent[] = []
    const unsubscribe = subscribeToOrderEvents((event) => events.push(event))
    const target = createSeedOrders()[0]
    if (target === undefined) {
      throw new Error("시드 주문이 없습니다.")
    }
    const command: BulkUpdateCommand = { orderIds: [target.id], status: "SHIPPING" }

    try {
      // When — mutation 완료 (460ms 지연)
      const updatedPromise = bulkUpdateOrders(command)
      await vi.advanceTimersByTimeAsync(460)
      const updated = await updatedPromise

      // Then — 반환값은 변경 후 상태
      expect(updated).toHaveLength(1)
      expect(updated[0]?.id).toBe(target.id)
      expect(updated[0]?.status).toBe("SHIPPING")
      expect(updated[0]?.version).toBe(target.version + 1)

      // 지연 이벤트 전에는 emit이 없다
      expect(events).toHaveLength(0)

      // 900ms 후 emit되는 이벤트도 변경 후 상태 (변경 전 객체 아님)
      await vi.advanceTimersByTimeAsync(900)
      expect(events).toHaveLength(1)
      const emitted = events[0]?.order
      expect(emitted?.id).toBe(target.id)
      expect(emitted?.status).toBe("SHIPPING")
      expect(emitted?.version).toBe(target.version + 1)
    } finally {
      unsubscribe()
    }
  })
})
