import { VueQueryPlugin } from "@tanstack/vue-query"
import { mount } from "@vue/test-utils"
import { defineComponent, h, ref } from "vue"
import { describe, expect, it } from "vitest"

import { useOrdersQuery } from "@/composables/useOrdersQuery"
import { DEFAULT_FILTERS, type OrderFilters } from "@/domain/order"

const setupOrdersQuery = (initialFilters: OrderFilters) => {
  const filters = ref<OrderFilters>(initialFilters)
  let queryKey!: ReturnType<typeof useOrdersQuery>["queryKey"]

  const wrapper = mount(
    defineComponent({
      setup() {
        const ordersQuery = useOrdersQuery(filters)
        queryKey = ordersQuery.queryKey
        return () => h("div")
      },
    }),
    {
      global: {
        plugins: [VueQueryPlugin],
      },
    },
  )

  return { wrapper, filters, queryKey }
}

describe("useOrdersQuery queryKey", () => {
  it("includes every filter field so the key changes when filters change", () => {
    // Given
    const { wrapper, filters, queryKey } = setupOrdersQuery(DEFAULT_FILTERS)

    const baseKey = queryKey.value
    expect(baseKey[0]).toBe("orders")

    // When / Then: 각 필터 변경이 queryKey에 반영된다.
    filters.value = { ...filters.value, search: "김" }
    expect(queryKey.value).not.toEqual(baseKey)
    expect(queryKey.value[1]).toBe("김")

    filters.value = { ...filters.value, status: "PAID" }
    expect(queryKey.value[2]).toBe("PAID")

    filters.value = { ...filters.value, dateRange: "90d" }
    expect(queryKey.value[3]).toBe("90d")

    filters.value = { ...filters.value, sort: "amount-desc" }
    expect(queryKey.value[4]).toBe("amount-desc")

    filters.value = { ...filters.value, page: 2 }
    expect(queryKey.value[5]).toBe(2)

    wrapper.unmount()
  })
})
