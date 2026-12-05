import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query"
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils"
import { createMemoryHistory, createRouter, type Router } from "vue-router"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { BulkUpdateCommand } from "@/api/orderApi"
import type { OrderFilters, OrderId } from "@/domain/order"
import BulkActionBar from "@/components/BulkActionBar.vue"

const { bulkUpdateSpy, fetchOrdersSpy } = vi.hoisted(() => ({
  bulkUpdateSpy: vi.fn(),
  fetchOrdersSpy: vi.fn(),
}))

vi.mock("@/api/orderApi", async () => {
  const { createSeedOrders, filterOrders } = await import("@/domain/orderData")
  const seed = createSeedOrders()

  fetchOrdersSpy.mockImplementation(async (filters: OrderFilters) => filterOrders(seed, filters))
  bulkUpdateSpy.mockImplementation(async (command: BulkUpdateCommand) =>
    seed
      .filter((order) => command.orderIds.includes(order.id))
      .map((order) => ({ ...order, status: command.status, version: order.version + 1 })),
  )

  return {
    fetchOrders: fetchOrdersSpy,
    fetchOrder: vi.fn(async (orderId: OrderId) => {
      const order = seed.find((candidate) => candidate.id === orderId)
      if (order === undefined) {
        throw new Error(`주문을 찾을 수 없습니다: ${orderId}`)
      }
      return order
    }),
    bulkUpdateOrders: bulkUpdateSpy,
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

const visibleOrderIds = (wrapper: VueWrapper): string[] =>
  wrapper
    .findAll("tbody tr")
    .map((row) => row.findAll("td")[1]?.text() ?? "")

const bulkCount = (wrapper: VueWrapper): number => {
  const bar = wrapper.findComponent(BulkActionBar)
  return bar.exists() ? Number(bar.props("count")) : 0
}

describe("OrdersView — 다중 선택과 필터의 상호작용", () => {
  let wrapper: VueWrapper | undefined

  beforeEach(() => {
    bulkUpdateSpy.mockClear()
    fetchOrdersSpy.mockClear()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it("필터를 적용하면 선택이 초기화된다", async () => {
    const mounted = await mountView()
    wrapper = mounted.wrapper

    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    await checkboxes[0]?.setValue(true)
    await checkboxes[1]?.setValue(true)
    expect(bulkCount(wrapper)).toBe(2)

    await wrapper.find("#order-status").setValue("PAID")
    await wrapper.find("form.filter-panel").trigger("submit")
    await flushPromises()

    expect(bulkCount(wrapper)).toBe(0)
  })

  it("페이지를 이동하면 선택이 초기화된다", async () => {
    const mounted = await mountView()
    wrapper = mounted.wrapper

    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    await checkboxes[0]?.setValue(true)
    expect(bulkCount(wrapper)).toBe(1)

    await wrapper.find(".pagination button:last-of-type").trigger("click")
    await flushPromises()

    expect(bulkCount(wrapper)).toBe(0)
  })

  it("선택된 주문 id가 그대로 bulkUpdateOrders에 전달된다", async () => {
    const mounted = await mountView()
    wrapper = mounted.wrapper

    const ids = visibleOrderIds(wrapper)
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    await checkboxes[0]?.setValue(true)
    await checkboxes[2]?.setValue(true)

    const bar = wrapper.findComponent(BulkActionBar)
    bar.vm.$emit("submit", "SHIPPING")
    await flushPromises()

    expect(bulkUpdateSpy).toHaveBeenCalledTimes(1)
    const command = bulkUpdateSpy.mock.calls[0]?.[0] as BulkUpdateCommand
    expect(command.orderIds).toEqual([ids[0], ids[2]])
    expect(command.status).toBe("SHIPPING")
  })

  it("상태 변경 성공 후 선택이 해제되고 완료 토스트가 표시된다", async () => {
    const mounted = await mountView()
    wrapper = mounted.wrapper

    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    await checkboxes[0]?.setValue(true)
    await checkboxes[1]?.setValue(true)

    const bar = wrapper.findComponent(BulkActionBar)
    bar.vm.$emit("submit", "COMPLETED")
    await flushPromises()

    expect(bulkCount(wrapper)).toBe(0)
    expect(wrapper.find(".toast").text()).toContain("2건의 상태를 변경했습니다")
  })
})
