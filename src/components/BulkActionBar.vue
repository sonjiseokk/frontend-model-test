<script setup lang="ts">
import { ref } from "vue"
import { IconBolt, IconLoader2 } from "@tabler/icons-vue"

import { OrderStatusSchema, type OrderStatus } from "@/domain/order"

defineProps<{
  count: number
  pending: boolean
}>()

const emit = defineEmits<{
  submit: [status: OrderStatus]
  clear: []
}>()

const targetStatus = ref<OrderStatus>("PREPARING")

const updateStatus = (event: Event): void => {
  const select = event.target
  if (select instanceof HTMLSelectElement) {
    targetStatus.value = OrderStatusSchema.parse(select.value)
  }
}
</script>

<template>
  <Transition name="bulk-bar">
    <div v-if="count > 0" class="bulk-action-bar" aria-label="선택 주문 일괄 처리">
      <div>
        <strong>{{ count }}건 선택</strong>
        <button class="text-button" type="button" :disabled="pending" @click="emit('clear')">
          선택 해제
        </button>
      </div>
      <div class="bulk-controls">
        <label for="bulk-status">변경할 상태</label>
        <select id="bulk-status" :value="targetStatus" :disabled="pending" @change="updateStatus">
          <option value="PREPARING">배송 준비</option>
          <option value="SHIPPING">배송 중</option>
          <option value="COMPLETED">배송 완료</option>
        </select>
        <button
          class="button primary"
          type="button"
          :disabled="pending"
          @click="emit('submit', targetStatus)"
        >
          <IconLoader2 v-if="pending" class="spin" :size="18" aria-hidden="true" />
          <IconBolt v-else :size="18" :stroke-width="1.8" aria-hidden="true" />
          {{ pending ? "변경 중" : "상태 변경" }}
        </button>
      </div>
    </div>
  </Transition>
</template>
