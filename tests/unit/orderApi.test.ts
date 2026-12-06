import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  fetchOrders,
  resetOrderApi,
  subscribeToOrderEvents,
  type OrderEvent,
} from "@/api/orderApi"
import type { OrderFilters } from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

const ALL_ORDERS_FILTERS: OrderFilters = {
  search: "",
  status: "ALL",
  dateRange: "90d",
  sort: "newest",
  page: 1,
}

describe("bulkUpdateOrders", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("emits the updated order state after the delay, not the pre-update snapshot", async () => {
    // Given
    const events: OrderEvent[] = []
    const unsubscribe = subscribeToOrderEvents((event) => {
      events.push(event)
    })
    const target = createSeedOrders()[0]
    if (target === undefined) {
      throw new Error("시드 주문이 없습니다.")
    }

    const pending = bulkUpdateOrders({ orderIds: [target.id], status: "SHIPPING" })

    // When — the update completes after the 460ms network delay
    await vi.advanceTimersByTimeAsync(460)
    const updated = await pending

    // Then — the returned orders carry the new status and bumped version
    expect(updated).toHaveLength(1)
    expect(updated[0]?.status).toBe("SHIPPING")
    expect(updated[0]?.version).toBe(target.version + 1)

    // And — no event has been emitted before the 900ms delay elapses
    expect(events).toHaveLength(0)

    // When — the delayed event fires
    await vi.advanceTimersByTimeAsync(900)

    // Then — the emitted order matches the post-update state
    expect(events).toHaveLength(1)
    expect(events[0]?.order.id).toBe(target.id)
    expect(events[0]?.order.status).toBe("SHIPPING")
    expect(events[0]?.order.version).toBe(target.version + 1)

    unsubscribe()
  })

  it("leaves unselected orders unchanged", async () => {
    // Given
    const [target, other] = createSeedOrders()
    if (target === undefined || other === undefined) {
      throw new Error("시드 주문이 없습니다.")
    }

    // When
    const pending = bulkUpdateOrders({ orderIds: [target.id], status: "COMPLETED" })
    await vi.advanceTimersByTimeAsync(460)
    await pending
    await vi.advanceTimersByTimeAsync(900)

    const pagePromise = fetchOrders(ALL_ORDERS_FILTERS)
    await vi.advanceTimersByTimeAsync(180)
    const page = await pagePromise

    // Then
    const fetchedTarget = page.items.find((order) => order.id === target.id)
    const fetchedOther = page.items.find((order) => order.id === other.id)
    expect(fetchedTarget?.status).toBe("COMPLETED")
    expect(fetchedOther?.status).toBe(other.status)
    expect(fetchedOther?.version).toBe(other.version)
  })
})
