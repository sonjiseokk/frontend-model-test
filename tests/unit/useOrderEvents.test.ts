import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query"
import { mount } from "@vue/test-utils"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { defineComponent, h } from "vue"
import type { OrderEvent } from "@/api/orderApi"
import { useOrderEvents } from "@/composables/useOrderEvents"
import {
  DEFAULT_FILTERS,
  type Order,
  OrderIdSchema,
  OrderSchema,
  type OrdersPage,
} from "@/domain/order"

// replaceOrder는 useOrderEvents 모듈 내부 함수이므로 컴포저블을 통해 간접 검증한다.
const captured = vi.hoisted(() => ({
  listener: undefined as undefined | ((event: OrderEvent) => void),
  unsubscribed: false,
}))

vi.mock("@/api/orderApi", () => ({
  subscribeToOrderEvents: (listener: (event: OrderEvent) => void) => {
    captured.listener = listener
    return () => {
      captured.unsubscribed = true
    }
  },
}))

const TARGET_ID = OrderIdSchema.parse("ORD-1047")

function makeOrder(
  overrides: Partial<Order> & Pick<Order, "id" | "version" | "status">,
): Order {
  return OrderSchema.parse({
    customerName: "김민수",
    amount: 45_000,
    orderedAt: "2026-07-01T09:00:00.000Z",
    channel: "자사몰",
    ...overrides,
  })
}

function makePage(orders: Order[]): OrdersPage {
  return { items: orders, total: orders.length, page: 1, pageSize: 8 }
}

const TestHost = defineComponent({
  setup() {
    useOrderEvents()
    return () => h("div")
  },
})

let queryClient: QueryClient

function mountHost() {
  return mount(TestHost, {
    global: {
      plugins: [[VueQueryPlugin, { queryClient }]],
    },
  })
}

function emitEvent(order: Order) {
  captured.listener?.({ order, occurredAt: new Date().toISOString() })
}

describe("useOrderEvents", () => {
  beforeEach(() => {
    captured.listener = undefined
    captured.unsubscribed = false
    queryClient = new QueryClient()
  })

  afterEach(() => {
    queryClient.clear()
  })

  it("ignores an event older than the cached order version", () => {
    // Given: 캐시에 version 2인 주문이 있고
    queryClient.setQueryData<OrdersPage>(
      ["orders", DEFAULT_FILTERS] as const,
      makePage([makeOrder({ id: TARGET_ID, version: 2, status: "PREPARING" })]),
    )
    mountHost()

    // When: 더 오래된 version 1 이벤트가 오면
    emitEvent(makeOrder({ id: TARGET_ID, version: 1, status: "SHIPPING" }))

    // Then: 캐시는 여전히 version 2를 유지한다
    const page = queryClient.getQueryData<OrdersPage>(["orders", DEFAULT_FILTERS] as const)
    expect(captured.listener).toBeDefined()
    expect(page?.items[0]?.version).toBe(2)
    expect(page?.items[0]?.status).toBe("PREPARING")
  })

  it("replaces the cached order when the event version is newer", () => {
    // Given: 캐시에 version 2인 주문이 있고
    queryClient.setQueryData<OrdersPage>(
      ["orders", DEFAULT_FILTERS] as const,
      makePage([makeOrder({ id: TARGET_ID, version: 2, status: "PREPARING" })]),
    )
    mountHost()

    // When: 더 새로운 version 3 이벤트가 오면
    emitEvent(makeOrder({ id: TARGET_ID, version: 3, status: "SHIPPING" }))

    // Then: 캐시의 주문이 새 이벤트로 교체된다
    const page = queryClient.getQueryData<OrdersPage>(["orders", DEFAULT_FILTERS] as const)
    expect(page?.items[0]?.version).toBe(3)
    expect(page?.items[0]?.status).toBe("SHIPPING")
  })

  it("broadcasts one event to every cached orders query key", () => {
    // Given: 전체 목록과 검색 결과 두 쿼리가 모두 캐시되어 있고
    const keyAll = ["orders", DEFAULT_FILTERS] as const
    const keySearch = ["orders", { ...DEFAULT_FILTERS, search: "김" }] as const
    queryClient.setQueryData<OrdersPage>(
      keyAll,
      makePage([makeOrder({ id: TARGET_ID, version: 2, status: "PREPARING" })]),
    )
    queryClient.setQueryData<OrdersPage>(
      keySearch,
      makePage([makeOrder({ id: TARGET_ID, version: 2, status: "PREPARING" })]),
    )
    mountHost()

    // When: 하나의 이벤트가 오면
    emitEvent(makeOrder({ id: TARGET_ID, version: 3, status: "SHIPPING" }))

    // Then: 두 쿼리 캐시 모두 갱신된다
    const allPage = queryClient.getQueryData<OrdersPage>(keyAll)
    const searchPage = queryClient.getQueryData<OrdersPage>(keySearch)
    expect(allPage?.items[0]?.version).toBe(3)
    expect(allPage?.items[0]?.status).toBe("SHIPPING")
    expect(searchPage?.items[0]?.version).toBe(3)
    expect(searchPage?.items[0]?.status).toBe("SHIPPING")
  })

  it("does not throw when no orders query is cached", () => {
    // Given: orders 쿼리 캐시가 비어 있고
    mountHost()

    // When: 이벤트가 오면
    // Then: 오류 없이 무시된다
    const incoming = makeOrder({ id: TARGET_ID, version: 3, status: "SHIPPING" })
    expect(() => emitEvent(incoming)).not.toThrow()
    expect(
      queryClient.getQueryData<OrdersPage>(["orders", DEFAULT_FILTERS] as const),
    ).toBeUndefined()
  })

  it("unsubscribes from order events when the host unmounts", () => {
    // Given: 컴포저블이 마운트되어 구독 중이고
    const wrapper = mountHost()
    expect(captured.listener).toBeDefined()

    // When: 호스트가 언마운트되면
    wrapper.unmount()

    // Then: 구독 해제 함수가 호출된다
    expect(captured.unsubscribed).toBe(true)
  })
})
