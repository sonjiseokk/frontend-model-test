import { flushPromises, mount } from "@vue/test-utils"
import { QueryClient, VueQueryPlugin } from "@tanstack/vue-query"
import { defineComponent, nextTick, ref } from "vue"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { bulkUpdateOrders, resetOrderApi, subscribeToOrderEvents } from "@/api/orderApi"
import OrderTable from "@/components/OrderTable.vue"
import { replaceOrder } from "@/composables/useOrderEvents"
import { useOrdersQuery } from "@/composables/useOrdersQuery"
import {
  DEFAULT_FILTERS,
  type Order,
  type OrderFilters,
  OrderIdSchema,
  type OrdersPage,
} from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

const mocks = vi.hoisted(async () => {
  const { reactive } = await import("vue")
  return {
    route: reactive<{ query: Record<string, string>; params: Record<string, string> }>({
      query: {},
      params: {},
    }),
    push: vi.fn(),
    back: vi.fn(),
  }
})

vi.mock("vue-router", async () => {
  const m = await mocks
  return {
    useRoute: () => m.route,
    useRouter: () => ({ push: m.push, back: m.back }),
    RouterLink: { template: "<a><slot /></a>" },
  }
})

const OrdersView = (await import("@/views/OrdersView.vue")).default

const orderIdOf = (raw: string) => OrderIdSchema.parse(raw)

const makePage = (orders: readonly Order[], page = 1, pageSize = 8): OrdersPage => ({
  items: orders,
  total: orders.length,
  page,
  pageSize,
})

const waitFor = async (predicate: () => boolean, timeoutMs = 4_000): Promise<void> => {
  const startedAt = Date.now()
  while (!predicate()) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error("조건 대기 시간 초과")
    }
    await new Promise((resolve) => setTimeout(resolve, 25))
    await flushPromises()
  }
}

const mountOrdersView = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = mount(OrdersView, {
    global: { plugins: [[VueQueryPlugin, { queryClient }]] },
  })
  return { wrapper, queryClient }
}

const rowIds = (wrapper: ReturnType<typeof mountOrdersView>["wrapper"]): string[] =>
  wrapper.findAll("tbody tr").map((row) => row.find("td.data-cell").text())

beforeEach(() => {
  resetOrderApi()
  mocks.route.query = {}
  mocks.route.params = {}
})

afterEach(() => {
  vi.useRealTimers()
})

describe("useOrdersQuery queryKey", () => {
  it("status, dateRange, sort 변경 시 queryKey가 모두 변한다", async () => {
    const filters = ref<OrderFilters>({ ...DEFAULT_FILTERS })
    const Harness = defineComponent({
      setup() {
        const query = useOrdersQuery(filters)
        return () => JSON.stringify(query.queryKey.value)
      },
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const wrapper = mount(Harness, {
      global: { plugins: [[VueQueryPlugin, { queryClient }]] },
    })

    const baseKey = wrapper.text()

    filters.value = { ...filters.value, status: "PAID" }
    await nextTick()
    expect(wrapper.text()).not.toEqual(baseKey)

    filters.value = { ...filters.value, status: "ALL", dateRange: "90d" }
    await nextTick()
    expect(wrapper.text()).not.toEqual(baseKey)

    filters.value = { ...filters.value, dateRange: "30d", sort: "amount-desc" }
    await nextTick()
    expect(wrapper.text()).not.toEqual(baseKey)
  })
})

describe("replaceOrder version 가드", () => {
  const seed = createSeedOrders()
  const base = seed[0] as Order
  const page = makePage([base])

  it("낮은 version의 이벤트는 캐시를 덮어쓰지 않는다", () => {
    const stale = { ...base, status: "CANCELLED" as const, version: base.version - 1 }
    expect(replaceOrder(page, stale)).toBe(page)
  })

  it("같은 version의 이벤트는 교체하지 않는다", () => {
    expect(replaceOrder(page, { ...base, status: "CANCELLED" as const })).toBe(page)
  })

  it("더 높은 version의 이벤트만 반영한다", () => {
    const fresh = { ...base, status: "SHIPPING" as const, version: base.version + 1 }
    const result = replaceOrder(page, fresh)
    expect(result?.items[0]?.status).toBe("SHIPPING")
    expect(result?.items[0]?.version).toBe(base.version + 1)
  })
})

describe("bulkUpdateOrders 이벤트", () => {
  it("저장된 최신 버전의 주문을 이벤트로 방출한다 (stale 스냅샷 아님)", async () => {
    vi.useFakeTimers()
    const events: Order[] = []
    const unsubscribe = subscribeToOrderEvents(({ order }) => events.push(order))

    const target = createSeedOrders()[0] as Order
    const promise = bulkUpdateOrders({ orderIds: [target.id], status: "SHIPPING" })
    await vi.advanceTimersByTimeAsync(500)
    await promise
    await vi.advanceTimersByTimeAsync(1_000)

    expect(events).toHaveLength(1)
    expect(events[0]?.id).toBe(target.id)
    expect(events[0]?.status).toBe("SHIPPING")
    expect(events[0]?.version).toBe(target.version + 1)
    unsubscribe()
  })
})

describe("OrderTable 선택 인터랙션", () => {
  const seed = createSeedOrders().slice(0, 3)
  const page = makePage(seed)

  it("체크 토글 시 행 인덱스가 아닌 주문 ID를 emit한다", async () => {
    const wrapper = mount(OrderTable, {
      props: { page, loading: false, errorMessage: undefined, selectedOrderIds: [] },
    })

    await wrapper.findAll('input[type="checkbox"]')[1]!.trigger("change")

    expect(wrapper.emitted("toggle")?.[0]).toEqual([seed[1]!.id])
  })

  it("selectedOrderIds에 포함된 주문만 체크된다", () => {
    const wrapper = mount(OrderTable, {
      props: {
        page,
        loading: false,
        errorMessage: undefined,
        selectedOrderIds: [seed[2]!.id],
      },
    })

    const checks = wrapper.findAll('input[type="checkbox"]')
    expect((checks[0]!.element as HTMLInputElement).checked).toBe(false)
    expect((checks[2]!.element as HTMLInputElement).checked).toBe(true)
  })
})

describe("OrdersView 라우트↔필터 동기화 및 ID 기반 선택", () => {
  it("route.query가 바뀌면 filters를 다시 파싱해 목록에 반영한다", async () => {
    const { wrapper } = mountOrdersView()
    await waitFor(() => wrapper.findAll("tbody tr").length > 0)

    mocks.route.query = { status: "PAID", range: "30d", sort: "newest", page: "1" }
    await nextTick()
    await waitFor(() =>
      wrapper.findAll("tbody tr").length > 0 &&
      wrapper.findAll("tbody tr").every((row) => row.text().includes("결제 완료")),
    )
  })

  it("정렬 필터가 바뀌어도 선택한 주문 ID는 다른 주문으로 이동하지 않는다", async () => {
    const { wrapper } = mountOrdersView()
    await waitFor(() => wrapper.findAll("tbody tr").length > 0)

    const initialRowIds = rowIds(wrapper)
    const firstRowId = initialRowIds[0]!
    const firstCheckbox = wrapper.findAll('input[type="checkbox"]')[0]!
    await firstCheckbox.trigger("change")
    expect((firstCheckbox.element as HTMLInputElement).checked).toBe(true)

    // 브라우저 뒤로가기 상황 재현: URL의 정렬만 변경
    mocks.route.query = { range: "30d", sort: "amount-desc", page: "1" }
    await nextTick()
    await waitFor(() => {
      const current = rowIds(wrapper)
      return current.length > 0 && current.join(",") !== initialRowIds.join(",")
    })

    const targetCheckbox = wrapper
      .findAll("tbody tr")
      .find((row) => row.find("td.data-cell").text() === firstRowId)!
      .find('input[type="checkbox"]')!
    expect((targetCheckbox.element as HTMLInputElement).checked).toBe(true)
  })
})