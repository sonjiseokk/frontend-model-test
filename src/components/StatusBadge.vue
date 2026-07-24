<script setup lang="ts">
import { computed } from "vue"

import {
  assertNever,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from "@/domain/order"

const props = defineProps<{
  status: OrderStatus
}>()

const tone = computed(() => {
  switch (props.status) {
    case "PAID":
      return "success"
    case "PREPARING":
      return "warning"
    case "SHIPPING":
      return "info"
    case "COMPLETED":
      return "success"
    case "CANCELLED":
      return "error"
    default:
      return assertNever(props.status)
  }
})
</script>

<template>
  <span class="status-badge" :data-tone="tone">{{ ORDER_STATUS_LABELS[status] }}</span>
</template>
