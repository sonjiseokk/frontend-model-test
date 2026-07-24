<script setup lang="ts">
import { IconSearch } from "@tabler/icons-vue"

import {
  DateRangeSchema,
  type OrderFilters,
  OrderStatusSchema,
  SortOrderSchema,
} from "@/domain/order"

const filters = defineModel<OrderFilters>({ required: true })

const emit = defineEmits<{
  apply: []
  reset: []
}>()

const updateSearch = (event: Event): void => {
  const input = event.target
  if (input instanceof HTMLInputElement) {
    filters.value = { ...filters.value, search: input.value }
  }
}

const updateStatus = (event: Event): void => {
  const select = event.target
  if (select instanceof HTMLSelectElement) {
    filters.value = {
      ...filters.value,
      status:
        select.value === "ALL"
          ? "ALL"
          : OrderStatusSchema.parse(select.value),
    }
  }
}

const updateDateRange = (event: Event): void => {
  const select = event.target
  if (select instanceof HTMLSelectElement) {
    filters.value = { ...filters.value, dateRange: DateRangeSchema.parse(select.value) }
  }
}

const updateSort = (event: Event): void => {
  const select = event.target
  if (select instanceof HTMLSelectElement) {
    filters.value = { ...filters.value, sort: SortOrderSchema.parse(select.value) }
  }
}
</script>

<template>
  <form class="filter-panel" aria-label="주문 필터" @submit.prevent="emit('apply')">
    <div class="field search-field">
      <label for="order-search">주문 검색</label>
      <div class="input-with-icon">
        <IconSearch :size="17" :stroke-width="1.8" aria-hidden="true" />
        <input
          id="order-search"
          :value="filters.search"
          type="search"
          autocomplete="off"
          placeholder="주문번호 또는 고객명"
          @input="updateSearch"
        />
      </div>
    </div>
    <div class="field">
      <label for="order-status">주문 상태</label>
      <select id="order-status" :value="filters.status" @change="updateStatus">
        <option value="ALL">전체 상태</option>
        <option value="PAID">결제 완료</option>
        <option value="PREPARING">배송 준비</option>
        <option value="SHIPPING">배송 중</option>
        <option value="COMPLETED">배송 완료</option>
        <option value="CANCELLED">취소</option>
      </select>
    </div>
    <div class="field">
      <label for="date-range">주문 기간</label>
      <select id="date-range" :value="filters.dateRange" @change="updateDateRange">
        <option value="7d">최근 7일</option>
        <option value="30d">최근 30일</option>
        <option value="90d">최근 90일</option>
      </select>
    </div>
    <div class="field">
      <label for="sort-order">정렬</label>
      <select id="sort-order" :value="filters.sort" @change="updateSort">
        <option value="newest">최신 주문순</option>
        <option value="amount-desc">금액 높은순</option>
      </select>
    </div>
    <div class="filter-actions">
      <button class="button secondary" type="button" @click="emit('reset')">초기화</button>
      <button class="button primary" type="submit">필터 적용</button>
    </div>
  </form>
</template>
