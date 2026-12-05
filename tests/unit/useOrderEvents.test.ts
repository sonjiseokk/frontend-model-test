import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query"
import { mount, type VueWrapper } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"

import { OrderIdSchema, type Order, type OrdersPage } from "@/domain/order"

const { subscribeSpy } = vi.hoisted(() => ({
  subscribeSpy: vi.fn(),
}))

vi.mock("@/api/orderApi", () => ({
  subscribeToOrderEvents: subscribeSpy,
}))

import { useOrderEvents } from "@/composables/useOrderEvents"

type OrderEventListener = (event: { order: Order; occurredAt: string }) => void

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: OrderIdSchema.parse("ORD-1048"),
  customerName: "김민수",
  status: "PAID",
  amount: 17_900,
  orderedAt: "2026-07-24T09:12:00.000Z",
  channel: "자사몰",
  version: 12,
  ...overrides,
})

const CACHE_KEY = ["orders", "", "ALL", "30d", "newest", 1] as const

const mountWithClient = (): QueryClient => {
  const queryClient = new QueryClient()
  const TestComponent = {
    setup() {
      useOrderEvents()
      return () => null
    },
  }
  mount(TestComponent, {
    global: {
      plugins: [[VueQueryPlugin, { queryClient }]],
    },
  })
  return queryClient
}

const emitOrderEvent = (order: Order): void => {
  const listener = subscribeSpy.mock.calls.at(-1)?.[0] as OrderEventListener | undefined
  listener?.({ order, occurredAt: new Date().toISOString() })
}

const seedCache = (queryClient: QueryClient, order: Order): void => {
  queryClient.setQueryData<OrdersPage>(CACHE_KEY, {
    items: [order],
    total: 1,
    page: 1,
    pageSize: 8,
  })
}

describe("useOrderEvents — 실시간 이벤트의 캐시 반영", () => {
  let wrapper: VueWrapper | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    subscribeSpy.mockClear()
  })

  it("신버전 이벤트(version 증가)는 캐시의 주문을 교체한다", () => {
    const queryClient = mountWithClient()
    seedCache(queryClient, makeOrder())

    emitOrderEvent(makeOrder({ status: "SHIPPING", version: 13 }))

    const page = queryClient.getQueryData<OrdersPage>(CACHE_KEY)
    expect(page?.items[0]?.status).toBe("SHIPPING")
    expect(page?.items[0]?.version).toBe(13)
  })

  it("stale 이벤트(version이 같거나 낮음)는 최신화된 캐시를 덮어쓰지 않는다", () => {
    // refetch로 버전 13까지 최신화된 캐시에, 지연 도착한 구버전(12) 이벤트가 오는 상황
    const queryClient = mountWithClient()
    seedCache(queryClient, makeOrder({ status: "SHIPPING", version: 13 }))

    emitOrderEvent(makeOrder({ status: "PAID", version: 12 }))

    const page = queryClient.getQueryData<OrdersPage>(CACHE_KEY)
    expect(page?.items[0]?.status).toBe("SHIPPING")
    expect(page?.items[0]?.version).toBe(13)
  })

  it("동일 version 이벤트도 기존 캐시를 유지한다", () => {
    const queryClient = mountWithClient()
    seedCache(queryClient, makeOrder({ status: "SHIPPING", version: 13 }))

    emitOrderEvent(makeOrder({ status: "PAID", version: 13 }))

    const page = queryClient.getQueryData<OrdersPage>(CACHE_KEY)
    expect(page?.items[0]?.status).toBe("SHIPPING")
  })

  it("다른 주문 id의 이벤트는 기존 항목을 변경하지 않는다", () => {
    const queryClient = mountWithClient()
    seedCache(queryClient, makeOrder())

    emitOrderEvent(makeOrder({ id: OrderIdSchema.parse("ORD-1047"), status: "CANCELLED", version: 99 }))

    const page = queryClient.getQueryData<OrdersPage>(CACHE_KEY)
    expect(page?.items[0]?.id).toBe("ORD-1048")
    expect(page?.items[0]?.status).toBe("PAID")
    expect(page?.items[0]?.version).toBe(12)
  })
})
