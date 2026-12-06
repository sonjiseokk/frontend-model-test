import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"

import OrderTable from "@/components/OrderTable.vue"
import type { OrdersPage } from "@/domain/order"
import { createSeedOrders } from "@/domain/orderData"

const buildPage = (): OrdersPage => {
  const items = createSeedOrders().slice(0, 3)
  return { items, total: items.length, page: 1, pageSize: items.length }
}

describe("OrderTable", () => {
  it("marks only the row whose id is selected", () => {
    // Given
    const page = buildPage()
    const firstId = page.items[0]?.id
    if (firstId === undefined) {
      throw new Error("테스트 데이터가 없습니다.")
    }

    // When
    const wrapper = mount(OrderTable, {
      props: {
        page,
        loading: false,
        errorMessage: undefined,
        selectedOrderIds: [firstId],
      },
    })

    // Then
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(3)
    expect(checkboxes[0]?.element.checked).toBe(true)
    expect(checkboxes[1]?.element.checked).toBe(false)
    expect(checkboxes[2]?.element.checked).toBe(false)
  })

  it("emits the order id (not the row index) when a checkbox is toggled", async () => {
    // Given
    const page = buildPage()
    const secondId = page.items[1]?.id
    if (secondId === undefined) {
      throw new Error("테스트 데이터가 없습니다.")
    }

    const wrapper = mount(OrderTable, {
      props: {
        page,
        loading: false,
        errorMessage: undefined,
        selectedOrderIds: [],
      },
    })

    // When
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    const secondCheckbox = checkboxes[1]
    if (secondCheckbox === undefined) {
      throw new Error("체크박스를 찾을 수 없습니다.")
    }
    await secondCheckbox.trigger("change")

    // Then
    const emitted = wrapper.emitted("toggle")
    expect(emitted).toHaveLength(1)
    expect(emitted[0]?.[0]).toBe(secondId)
  })
})
