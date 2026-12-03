<script setup lang="ts">
import { IconChevronRight, IconInbox } from "@tabler/icons-vue"

import type { Order, OrderId, OrdersPage } from "@/domain/order"
import StatusBadge from "@/components/StatusBadge.vue"

const props = defineProps<{
  page: OrdersPage | undefined
  loading: boolean
  errorMessage: string | undefined
  selectedOrderIds: readonly OrderId[]
}>

const emit = defineEmits<{
  toggle: [orderId: OrderId]
  open: [orderId: OrderId]
  retry: []
}>()

const isSelected = (orderId: OrderId): boolean => props.selectedOrderIds.includes(orderId)
const formatMoney = (amount: number): string => `${amount.toLocaleString("ko-KR")}원`
const formatDate = (isoDate: string): string =>
  new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoDate))

const openOrder = (order: Order): void => emit("open", order.id)
</script>

<template>
  <section class="table-panel" aria-labelledby="orders-heading">
    <div class="table-heading">
      <div>
        <h2 id="orders-heading">주문 목록</h2>
        <p>{{ page?.total.toLocaleString("ko-KR") ?? 0 }}건의 주문</p>
      </div>
      <span class="selection-summary" aria-live="polite">
        {{ selectedOrderIds.length }}건 선택
      </span>
    </div>

    <div v-if="loading && page === undefined" class="skeleton-list" aria-label="주문을 불러오는 중">
      <span v-for="index in 6" :key="index" class="skeleton-row" />
    </div>

    <div v-else-if="errorMessage" class="state-panel error-state" role="alert">
      <p>{{ errorMessage }}</p>
      <button class="button secondary" type="button" @click="emit('retry')">다시 시도</button>
    </div>

    <div v-else-if="page?.items.length === 0" class="state-panel">
      <IconInbox :size="34" :stroke-width="1.5" aria-hidden="true" />
      <p>현재 조건과 일치하는 주문이 없습니다.</p>
    </div>

    <div v-else class="table-scroll" tabindex="0" aria-label="주문 표, 가로로 스크롤 가능">
      <table>
        <caption class="sr-only">필터 조건에 맞는 주문 목록</caption>
        <thead>
          <tr>
            <th scope="col"><span class="sr-only">선택</span></th>
            <th scope="col">주문번호</th>
            <th scope="col">고객명</th>
            <th scope="col">상태</th>
            <th scope="col">채널</th>
            <th scope="col">주문금액</th>
            <th scope="col" aria-sort="descending">주문일</th>
            <th scope="col"><span class="sr-only">상세</span></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(order, index) in page?.items"
            :key="order.id"
            :class="{ selected: isSelected(order.id) }"
          >
            <td>
              <input
                type="checkbox"
                :checked="isSelected(order.id)"
                :aria-label="`${order.id} 주문 선택`"
                @change="emit('toggle', order.id)"
              />
            </td>
            <td class="data-cell">{{ order.id }}</td>
            <td>{{ order.customerName }}</td>
            <td><StatusBadge :status="order.status" /></td>
            <td>{{ order.channel }}</td>
            <td class="amount-cell">{{ formatMoney(order.amount) }}</td>
            <td class="data-cell">{{ formatDate(order.orderedAt) }}</td>
            <td>
              <button
                class="icon-button"
                type="button"
                :aria-label="`${order.id} 주문 상세 보기`"
                @click="openOrder(order)"
              >
                <IconChevronRight :size="18" :stroke-width="1.8" aria-hidden="true" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
