import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"

import OrderTable from "@/components/OrderTable.vue"
import { type Order, OrderIdSchema, type OrdersPage } from "@/domain/order"

const makeOrder = (id: string, overrides: Partial<Order> = {}): Order => ({
  id: OrderIdSchema.parse(id),
  customerName: "김민수",
  status: "PAID",
  amount: 17_900,
  orderedAt: "2026-06-24T09:00:00.000Z",
  channel: "자사몰",
  version: 1,
  ...overrides,
})

const page: OrdersPage = {
  items: [makeOrder("ORD-0001"), makeOrder("ORD-0002")],
  total: 2,
  page: 1,
  pageSize: 8,
}

describe("OrderTable", () => {
  it("emits the order id (not the row index) when a checkbox is toggled", async () => {
    // Given
    const wrapper = mount(OrderTable, {
      props: {
        page,
        loading: false,
        errorMessage: undefined,
        selectedIds: [],
      },
    })

    // When
    await wrapper.find('input[type="checkbox"]').trigger("change")

    // Then — index가 아니라 주문 id가 전달된다
    expect(wrapper.emitted("toggle")).toEqual([["ORD-0001"]])
  })

  it("marks only rows whose id is in selectedIds", () => {
    // Given
    const wrapper = mount(OrderTable, {
      props: {
        page,
        loading: false,
        errorMessage: undefined,
        selectedIds: [OrderIdSchema.parse("ORD-0002")],
      },
    })

    // When
    const checkboxes = wrapper.findAll('input[type="checkbox"]')

    // Then
    const first = checkboxes[0]?.element
    const second = checkboxes[1]?.element
    expect(first instanceof HTMLInputElement && first.checked).toBe(false)
    expect(second instanceof HTMLInputElement && second.checked).toBe(true)
  })
})
