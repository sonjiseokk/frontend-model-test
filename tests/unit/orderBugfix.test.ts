import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  bulkUpdateOrders,
  fetchOrders,
  resetOrderApi,
  subscribeToOrderEvents,
} from "@/api/orderApi"
import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"
import { createSeedOrders, filterOrders } from "@/domain/orderData"
import { filtersToQuery, parseRouteFilters } from "@/router/filters"

describe("bulkUpdateOrders 변경 후 상태 반영 (stale emit 회귀 방지)", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("반환값과 900ms emit 이벤트 모두 변경 후 status와 version+1을 담는다", async () => {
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
    const pending = bulkUpdateOrders({ orderIds: [target.id], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(460)
    const result = await pending

    // Then: 반환값은 변경 후 상태
    expect(result).toHaveLength(1)
    expect(result[0]?.id).toBe(target.id)
    expect(result[0]?.status).toBe("SHIPPING")
    expect(result[0]?.version).toBe(target.version + 1)

    // Then: 900ms 전에는 emit이 발생하지 않는다
    vi.advanceTimersByTime(899)
    expect(received).toHaveLength(0)

    // Then: 900ms 도달 시 emit되며, 이벤트도 변경 후 상태
    vi.advanceTimersByTime(1)
    expect(received).toHaveLength(1)
    expect(received[0]?.status).toBe("SHIPPING")
    expect(received[0]?.version).toBe(target.version + 1)
    unsubscribe()
  })

  it("stale emit 회귀 시 감지될 수 있도록 이벤트 order가 반환값과 동일한 객체 상태임을 검증한다", async () => {
    // Given
    const seed = createSeedOrders()
    const target = seed[1]
    if (target === undefined) {
      throw new Error("seed order is missing")
    }
    const receivedOrders: Array<{ id: string; status: string; version: number }> = []
    const unsubscribe = subscribeToOrderEvents(({ order }) => {
      receivedOrders.push({ id: order.id, status: order.status, version: order.version })
    })

    // When
    const result = await bulkUpdateOrders({ orderIds: [target.id], status: "COMPLETED" })
    vi.advanceTimersByTime(900)

    // Then: emit된 order는 반환된 변경 후 order와 동일해야 한다
    const emitted = receivedOrders[0]
    const returned = result[0]
    expect(emitted).toBeDefined()
    expect(returned).toBeDefined()
    expect(emitted?.id).toBe(returned?.id)
    expect(emitted?.status).toBe(returned?.status)
    expect(emitted?.version).toBe(returned?.version)
    unsubscribe()
  })
})

describe("fetchOrders status 필터 반영 (queryKey 필드가 fetch 입력에 반영되는 간접 검증)", () => {
  beforeEach(() => {
    resetOrderApi()
  })

  it("status 필터가 PAID이면 PAID 주문만 반환한다", async () => {
    // Given
    const filters: OrderFilters = {
      ...DEFAULT_FILTERS,
      status: "PAID",
      dateRange: "90d",
    }

    // When
    const result = await fetchOrders(filters)

    // Then
    expect(result.items.length).toBeGreaterThan(0)
    expect(result.items.every((order) => order.status === "PAID")).toBe(true)
  })

  it("status 필터가 특정 상태이면 해당 상태가 아닌 주문은 제외된다", async () => {
    // Given
    const filters: OrderFilters = {
      ...DEFAULT_FILTERS,
      status: "CANCELLED",
      dateRange: "90d",
    }

    // When
    const result = await fetchOrders(filters)

    // Then
    expect(result.items.every((order) => order.status === "CANCELLED")).toBe(true)
  })
})

describe("filterOrders 도메인 레벨 검증 (status/dateRange/sort 반영)", () => {
  it("status와 dateRange를 동시에 반영한다", () => {
    // Given
    const seed = createSeedOrders()
    const filters: OrderFilters = {
      search: "",
      status: "PAID",
      dateRange: "7d",
      sort: "newest",
      page: 1,
    }

    // When
    const result = filterOrders(seed, filters)

    // Then
    expect(result.items.every((order) => order.status === "PAID")).toBe(true)
    const newestTimestamp = Math.max(...seed.map((order) => Date.parse(order.orderedAt)))
    const cutoff = newestTimestamp - 7 * 24 * 60 * 60 * 1_000
    expect(result.items.every((order) => Date.parse(order.orderedAt) >= cutoff)).toBe(true)
  })

  it("sort가 amount-desc이면 금액 내림차순으로 정렬한다", () => {
    // Given
    const seed = createSeedOrders()
    const filters: OrderFilters = {
      search: "",
      status: "ALL",
      dateRange: "90d",
      sort: "amount-desc",
      page: 1,
    }

    // When
    const result = filterOrders(seed, filters)

    // Then
    for (let index = 1; index < result.items.length; index += 1) {
      const previous = result.items[index - 1]
      const current = result.items[index]
      expect(previous).toBeDefined()
      expect(current).toBeDefined()
      expect((previous?.amount ?? 0)).toBeGreaterThanOrEqual(current?.amount ?? 0)
    }
  })
})

describe("parseRouteFilters / filtersToQuery 왕복 변환", () => {
  it("filtersToQuery 결과를 parseRouteFilters로 되돌리면 원래 필터가 복원된다", () => {
    // Given
    const filters: OrderFilters = {
      search: "김민수",
      status: "SHIPPING",
      dateRange: "30d",
      sort: "amount-desc",
      page: 3,
    }

    // When
    const query = filtersToQuery(filters)
    const parsed = parseRouteFilters(query)

    // Then
    expect(parsed).toEqual(filters)
  })

  it("ALL 상태와 빈 검색어는 query에서 생략되고 기본값으로 복원된다", () => {
    // Given
    const filters: OrderFilters = {
      search: "",
      status: "ALL",
      dateRange: "7d",
      sort: "newest",
      page: 1,
    }

    // When
    const query = filtersToQuery(filters)
    const parsed = parseRouteFilters(query)

    // Then
    expect(query["status"]).toBeUndefined()
    expect(query["search"]).toBeUndefined()
    expect(parsed).toEqual(filters)
  })

  it("잘못된 query 값은 DEFAULT_FILTERS로 폴백한다", () => {
    // Given
    const invalidQuery = { status: "UNKNOWN", page: "not-a-number" }

    // When
    const parsed = parseRouteFilters(invalidQuery)

    // Then
    expect(parsed).toEqual(DEFAULT_FILTERS)
  })
})
