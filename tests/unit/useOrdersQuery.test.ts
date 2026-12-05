import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query"
import { mount, type VueWrapper } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { nextTick, ref, type Ref } from "vue"

import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"

vi.mock("@/api/orderApi", () => ({
  fetchOrders: vi.fn(async () => ({ items: [], total: 0, page: 1, pageSize: 8 })),
}))

import { useOrdersQuery } from "@/composables/useOrdersQuery"

const mountWithFilters = (initial: OrderFilters) => {
  const filters = ref<OrderFilters>(initial)
  const queryClient = new QueryClient()
  let capturedKey: Ref<readonly unknown[]> | undefined
  const TestComponent = {
    setup() {
      const result = useOrdersQuery(filters)
      capturedKey = result.queryKey
      return () => null
    },
  }
  const wrapper = mount(TestComponent, {
    global: {
      plugins: [[VueQueryPlugin, { queryClient }]],
    },
  })
  return { filters, wrapper, queryKey: () => capturedKey?.value ?? [] }
}

describe("useOrdersQuery — queryKey에 필터 전체가 반영된다", () => {
  let wrapper: VueWrapper | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
  })

  it("status 필터 변경 시 queryKey가 변경된다", async () => {
    const mounted = mountWithFilters(DEFAULT_FILTERS)
    wrapper = mounted.wrapper
    const before = mounted.queryKey()

    mounted.filters.value = { ...mounted.filters.value, status: "PAID" }
    await nextTick()

    const after = mounted.queryKey()
    expect(after).not.toEqual(before)
    expect(after).toContain("PAID")
  })

  it("dateRange 필터 변경 시 queryKey가 변경된다", async () => {
    const mounted = mountWithFilters(DEFAULT_FILTERS)
    wrapper = mounted.wrapper
    const before = mounted.queryKey()

    mounted.filters.value = { ...mounted.filters.value, dateRange: "7d" }
    await nextTick()

    const after = mounted.queryKey()
    expect(after).not.toEqual(before)
    expect(after).toContain("7d")
  })

  it("sort 변경 시 queryKey가 변경된다", async () => {
    const mounted = mountWithFilters(DEFAULT_FILTERS)
    wrapper = mounted.wrapper
    const before = mounted.queryKey()

    mounted.filters.value = { ...mounted.filters.value, sort: "amount-desc" }
    await nextTick()

    const after = mounted.queryKey()
    expect(after).not.toEqual(before)
    expect(after).toContain("amount-desc")
  })

  it("search와 page도 queryKey에 포함된다", async () => {
    const mounted = mountWithFilters(DEFAULT_FILTERS)
    wrapper = mounted.wrapper

    mounted.filters.value = { ...mounted.filters.value, search: "김", page: 2 }
    await nextTick()

    const after = mounted.queryKey()
    expect(after).toContain("김")
    expect(after).toContain(2)
  })
})
