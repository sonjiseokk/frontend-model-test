import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  resetOrderApi,
  subscribeToOrderEvents,
  type OrderEvent,
} from "@/api/orderApi"
import { createSeedOrders } from "@/domain/orderData"

describe("bulkUpdateOrders 실시간 이벤트 페이로드", () => {
  beforeEach(() => {
    resetOrderApi()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("지연 emit은 업데이트 이전 스냅샷이 아니라 업데이트된 주문을 전달한다", async () => {
    // Given
    const events: OrderEvent[] = []
    subscribeToOrderEvents((event) => {
      events.push(event)
    })
    const [target] = createSeedOrders()
    if (target === undefined) {
      throw new Error("시드 주문이 없습니다.")
    }

    // When — wait(460) 구간을 fake timer로 진행시켜 resolve
    const pending = bulkUpdateOrders({ orderIds: [target.id], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await pending

    // Then — 반환값은 새 상태와 version+1
    expect(updated).toHaveLength(1)
    expect(updated[0]?.status).toBe("SHIPPING")
    expect(updated[0]?.version).toBe(target.version + 1)

    // 900ms 지연 emit 이후 수신한 이벤트도 업데이트 후 값이어야 한다.
    // stale 스냅샷(PAID, version 그대로)을 emit회귀하면 이 단정이 실패한다.
    await vi.advanceTimersByTimeAsync(900)
    expect(events).toHaveLength(1)
    expect(events[0]?.order.id).toBe(target.id)
    expect(events[0]?.order.status).toBe("SHIPPING")
    expect(events[0]?.order.version).toBe(target.version + 1)
  })

  it("선택하지 않은 주문에 대한 이벤트는 emit하지 않는다", async () => {
    // Given
    const events: OrderEvent[] = []
    subscribeToOrderEvents((event) => {
      events.push(event)
    })
    const seeds = createSeedOrders()
    const [first, second] = seeds
    if (first === undefined || second === undefined) {
      throw new Error("시드 주문이 2건 이상 필요합니다.")
    }

    // When
    const pending = bulkUpdateOrders({ orderIds: [first.id], status: "COMPLETED" })
    await vi.advanceTimersByTimeAsync(460)
    await pending
    await vi.advanceTimersByTimeAsync(900)

    // Then
    expect(events.map((event) => event.order.id)).toEqual([first.id])
    expect(events[0]?.order.status).toBe("COMPLETED")
    expect(second.status).not.toBe("COMPLETED")
  })
})