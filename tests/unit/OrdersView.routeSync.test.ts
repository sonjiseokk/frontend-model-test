import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"
import { createMemoryHistory, createRouter, type Router } from "vue-router"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { OrderFilters } from "@/domain/order"

const { fetchOrdersSpy } = vi.hoisted(() => ({
  fetchOrdersSpy: vi.fn(),
}))

vi.mock("@/api/orderApi", async () => {
  const { createSeedOrders, filterOrders } = await import("@/domain/orderData")
  const seed = createSeedOrders()

  fetchOrdersSpy.mockImplementation(async (filters: OrderFilters) => filterOrders(seed, filters))

  return {
    fetchOrders: fetchOrdersSpy,
    fetchOrder: vi.fn(async (orderId: string) => {
      const order = seed.find((candidate) => candidate.id === orderId)
      if (order === undefined) {
        throw new Error(`주문을 찾을 수 없습니다: ${orderId}`)
      }
      return order
    }),
    bulkUpdateOrders: vi.fn(async () => []),
    subscribeToOrderEvents: vi.fn(() => () => {}),
  }
})

import OrdersView from "@/views/OrdersView.vue"

const mountView = async (initialUrl = "/orders") => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router: Router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/orders/:orderId?", name: "orders", component: OrdersView }],
  })
  await router.push(initialUrl)
  await router.isReady()

  const wrapper = mount(OrdersView, {
    global: {
      plugins: [[VueQueryPlugin, { queryClient }], router],
    },
  })
  await flushPromises()
  return { wrapper, router, queryClient }
}

const selectValue = (wrapper: VueWrapper, selector: string): string => {
  const element = wrapper.find(selector).element as HTMLSelectElement
  return element.value
}

describe("OrdersView — 라우트 쿼리와 필터의 동기화", () => {
  let wrapper: VueWrapper | undefined

  beforeEach(() => {
    fetchOrdersSpy.mockClear()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it("라우트 쿼리 변경(status)이 필터 폼에 반영된다", async () => {
    const mounted = await mountView("/orders")
    wrapper = mounted.wrapper

    await mounted.router.push({ name: "orders", query: { status: "PAID" } })
    await flushPromises()

    expect(selectValue(wrapper, "#order-status")).toBe("PAID")
  })

  it("라우트 쿼리 변경(range, sort)이 필터 폼에 반영된다", async () => {
    const mounted = await mountView("/orders")
    wrapper = mounted.wrapper

    await mounted.router.push({
      name: "orders",
      query: { range: "7d", sort: "amount-desc" },
    })
    await flushPromises()

    expect(selectValue(wrapper, "#date-range")).toBe("7d")
    expect(selectValue(wrapper, "#sort-order")).toBe("amount-desc")
  })

  it("상세 진입 후 뒤로 가면 필터 폼이 URL 쿼리와 일치한다", async () => {
    const mounted = await mountView("/orders?status=PAID&page=2")
    wrapper = mounted.wrapper

    // 상세 진입: 첫 번째 행의 상세 버튼 클릭
    await wrapper.find("tbody tr button.icon-button").trigger("click")
    await flushPromises()
    expect(mounted.router.currentRoute.value.params['orderId']).toBeDefined()

    // 브라우저 뒤로 가기
    await mounted.router.back()
    await flushPromises()

    expect(mounted.router.currentRoute.value.fullPath).toBe("/orders?status=PAID&page=2")
    expect(selectValue(wrapper, "#order-status")).toBe("PAID")
  })

  it("상세 진입 후 뒤로 가면 목록 조회도 URL 쿼리와 일치한다", async () => {
    const mounted = await mountView("/orders?status=PAID&page=2")
    wrapper = mounted.wrapper

    await wrapper.find("tbody tr button.icon-button").trigger("click")
    await flushPromises()

    await mounted.router.back()
    await flushPromises()

    const lastCall = fetchOrdersSpy.mock.calls.at(-1)?.[0] as OrderFilters | undefined
    expect(lastCall?.status).toBe("PAID")
    expect(lastCall?.page).toBe(2)
  })
})
