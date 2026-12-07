import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { defineComponent, nextTick, ref } from "vue"
import { mount } from "@vue/test-utils"
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query"

import { bulkUpdateOrders, resetOrderApi, subscribeToOrderEvents, type OrderEvent } from "@/api/orderApi"
import { replaceOrder } from "@/composables/useOrderEvents"
import { useOrdersQuery } from "@/composables/useOrdersQuery"
import type { Order, OrderFilters, OrdersPage } from "@/domain/order"
import { DEFAULT_FILTERS } from "@/domain/order"
import { filtersEqual, filtersToQuery, parseRouteFilters } from "@/router/filters"

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: "ORD-0001",
  customerName: "김철수",
  status: "PAID",
  amount: 10000,
  orderedAt: "2026-01-01T00:00:00.000Z",
  channel: "자사몰",
  version: 1,
  ...overrides,
})

const makePage = (items: readonly Order[]): OrdersPage => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 10,
})

describe("replaceOrder version guard", () => {
  it("replaces the item when the incoming version is newer", () => {
    // Given
    const page = makePage([makeOrder({ version: 2, status: "PAID" })])
    const incoming = makeOrder({ version: 3, status: "PREPARING" })

    // When
    const result = replaceOrder(page, incoming)

    // Then
    expect(result?.items[0]?.status).toBe("PREPARING")
    expect(result?.items[0]?.version).toBe(3)
  })

  it("ignores stale events whose version is older than the cached order", () => {
    // Given
    const page = makePage([makeOrder({ version: 5, status: "SHIPPING" })])
    const stale = makeOrder({ version: 4, status: "PAID" })

    // When
    const result = replaceOrder(page, stale)

    // Then
    expect(result).toBe(page)
    expect(result?.items[0]?.status).toBe("SHIPPING")
  })

  it("returns undefined for an undefined page", () => {
    expect(replaceOrder(undefined, makeOrder())).toBeUndefined()
  })
})

describe("bulkUpdateOrders event emission", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetOrderApi()
  })

  afterEach(() => {
    vi.useRealTimers()
    resetOrderApi()
  })

  it("emits the updated snapshot instead of the pre-update snapshot", async () => {
    // Given
    const events: OrderEvent[] = []
    subscribeToOrderEvents((event) => events.push(event))

    // When
    const pending = bulkUpdateOrders({ orderIds: ["ORD-0001"], status: "CANCELLED" })
    await vi.advanceTimersByTimeAsync(460)
    const updated = await pending
    await vi.advanceTimersByTimeAsync(900)
    await nextTick()

    // Then
    expect(updated[0]?.status).toBe("CANCELLED")
    expect(events).toHaveLength(1)
    expect(events[0]?.order.id).toBe("ORD-0001")
    expect(events[0]?.order.status).toBe("CANCELLED")
    expect(events[0]?.order.version).toBe((updated[0]?.version ?? 0))
  })
})

describe("useOrdersQuery queryKey", () => {
  const mountWithFilters = (filters: OrderFilters) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    })
    const filtersRef = ref<OrderFilters>(filters)
    let queryKey: ReturnType<typeof useOrdersQuery>["queryKey"] | undefined

    const wrapper = mount(
      defineComponent({
        setup() {
          const query = useOrdersQuery(filtersRef)
          queryKey = query.queryKey
          return () => null
        },
      }),
      { global: { plugins: [[VueQueryPlugin, { queryClient }]] } },
    )

    return { filtersRef, wrapper, getQueryKey: () => queryKey! }
  }

  it("changes the query key when status, dateRange, sort or page change", () => {
    // Given
    const { filtersRef, getQueryKey } = mountWithFilters(DEFAULT_FILTERS)
    const baseKey = [...getQueryKey().value]

    // When / Then
    filtersRef.value = { ...DEFAULT_FILTERS, status: "PAID" }
    expect(getQueryKey().value).not.toEqual(baseKey)

    filtersRef.value = { ...DEFAULT_FILTERS, dateRange: "7d" }
    expect(getQueryKey().value).not.toEqual(baseKey)

    filtersRef.value = { ...DEFAULT_FILTERS, sort: "amount-desc" }
    expect(getQueryKey().value).not.toEqual(baseKey)

    filtersRef.value = { ...DEFAULT_FILTERS, page: 2 }
    expect(getQueryKey().value).not.toEqual(baseKey)
  })

  it("keeps the same query key when no filter changes", () => {
    // Given
    const { filtersRef, getQueryKey } = mountWithFilters(DEFAULT_FILTERS)
    const baseKey = [...getQueryKey().value]

    // When
    filtersRef.value = { ...DEFAULT_FILTERS }

    // Then
    expect(getQueryKey().value).toEqual(baseKey)
  })
})

describe("route filters round trip", () => {
  it("parses and serializes filters without loss", () => {
    // Given
    const filters: OrderFilters = {
      search: "김",
      status: "SHIPPING",
      dateRange: "7d",
      sort: "amount-desc",
      page: 3,
    }

    // When
    const query = filtersToQuery(filters)
    const parsed = parseRouteFilters(query)

    // Then
    expect(parsed).toEqual(filters)
    expect(filtersEqual(parsed, filters)).toBe(true)
  })

  it("falls back to defaults for empty query", () => {
    expect(parseRouteFilters({})).toEqual(DEFAULT_FILTERS)
  })

  it("detects inequality when a single field differs", () => {
    // Given
    const filters: OrderFilters = { ...DEFAULT_FILTERS }

    // Then
    expect(filtersEqual(filters, { ...filters, status: "PAID" })).toBe(false)
    expect(filtersEqual(filters, { ...filters, page: 2 })).toBe(false)
  })
})