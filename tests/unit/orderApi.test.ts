import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  bulkUpdateOrders,
  fetchOrders,
  type OrderEvent,
  resetOrderApi,
  subscribeToOrderEvents,
} from "@/api/orderApi"
import { OrderIdSchema, type Order, type OrderFilters } from "@/domain/order"

const TARGET_ID = OrderIdSchema.parse("ORD-1047")

const SEARCH_FILTERS = {
  search: "1047",
  status: "ALL",
  dateRange: "90d",
  sort: "newest",
  page: 1,
} satisfies OrderFilters

// fetchOrders는 내부에서 window.setTimeout으로 지연되므로 타이머를 전진시켜 완료시킨다.
async function fetchSeedOrder(): Promise<Order> {
  const pagePromise = fetchOrders(SEARCH_FILTERS)
  await vi.advanceTimersByTimeAsync(180)
  const page = await pagePromise
  const found = page.items.find((order) => order.id === TARGET_ID)
  if (!found) {
    throw new Error("시드 주문 ORD-1047을 찾을 수 없습니다.")
  }
  return found
}

describe("orderApi", () => {
  let events: OrderEvent[]

  const subscribe = () =>
    subscribeToOrderEvents((event) => {
      events.push(event)
    })

  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
    events = []
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("updates the stored order immediately and emits the event after 900ms", async () => {
    // Given: 구독자가 이벤트를 수집 중이고
    const unsubscribe = subscribe()

    // When: 상태 변경 bulk 요청을 보내고 지연이 끝나면
    const bulkPromise = bulkUpdateOrders({ orderIds: [TARGET_ID], status: "PAID" })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await bulkPromise

    // Then: 응답에는 즉시 갱신된 주문이 담기고 이벤트는 아직 오지 않는다
    expect(updated).toHaveLength(1)
    expect(updated[0]?.id).toBe(TARGET_ID)
    expect(updated[0]?.status).toBe("PAID")
    expect(updated[0]?.version).toBe(13)
    expect(events).toHaveLength(0)

    // When: 900ms가 지나면
    await vi.advanceTimersByTimeAsync(900)

    // Then: 갱신된 주문을 담은 이벤트가 한 번 발행된다
    expect(events).toHaveLength(1)
    expect(events[0]?.order.id).toBe(TARGET_ID)
    expect(events[0]?.order.status).toBe("PAID")
    expect(events[0]?.order.version).toBe(13)
    unsubscribe()
  })

  it("reflects the bulk update in the next fetchOrders result", async () => {
    // Given: 시드 데이터의 주문이 준비 중 상태이고
    const before = await fetchSeedOrder()
    expect(before.status).toBe("PREPARING")
    expect(before.version).toBe(12)

    // When: 상태를 PAID로 변경하면
    const bulkPromise = bulkUpdateOrders({ orderIds: [TARGET_ID], status: "PAID" })
    await vi.advanceTimersByTimeAsync(460)
    await bulkPromise

    // Then: 이후 조회에서 변경된 주문이 반환된다
    const after = await fetchSeedOrder()
    expect(after.status).toBe("PAID")
    expect(after.version).toBe(13)
  })

  it("restores the seed data when resetOrderApi is called", async () => {
    // Given: 주문 상태를 변경한 뒤
    const bulkPromise = bulkUpdateOrders({ orderIds: [TARGET_ID], status: "CANCELLED" })
    await vi.advanceTimersByTimeAsync(460)
    await bulkPromise
    const changed = await fetchSeedOrder()
    expect(changed.status).toBe("CANCELLED")

    // When: resetOrderApi를 호출하면
    resetOrderApi()

    // Then: 시드 데이터가 복원된다
    const restored = await fetchSeedOrder()
    expect(restored.status).toBe("PREPARING")
    expect(restored.version).toBe(12)
  })

  it("stops emitting events after the listener unsubscribes", async () => {
    // Given: 구독 후 이벤트가 발행되기 전에
    const unsubscribe = subscribe()

    // When: 구독을 해제하고 지연 시간이 모두 지나면
    const bulkPromise = bulkUpdateOrders({ orderIds: [TARGET_ID], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    await bulkPromise
    unsubscribe()
    await vi.advanceTimersByTimeAsync(900)

    // Then: 해제 이후에는 이벤트가 발행되지 않는다
    expect(events).toHaveLength(0)
  })
})
