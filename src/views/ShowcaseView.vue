<script setup lang="ts">
import { ref } from "vue"

import AppShell from "@/components/AppShell.vue"
import StatusBadge from "@/components/StatusBadge.vue"

const selected = ref(false)
</script>

<template>
  <AppShell>
    <div class="showcase-page">
      <header class="page-header">
        <div>
          <p class="page-kicker">컴포넌트 상태 점검</p>
          <h1>컴포넌트 쇼케이스</h1>
          <p>제품 화면에서 사용하는 입력, 상태, 버튼의 시각 상태를 확인합니다.</p>
        </div>
      </header>

      <section class="showcase-section">
        <h2>버튼</h2>
        <div class="showcase-row">
          <button class="button primary" type="button">기본 작업</button>
          <button class="button secondary" type="button">보조 작업</button>
          <button class="button primary" type="button" disabled>처리 중</button>
        </div>
      </section>

      <section class="showcase-section">
        <h2>입력</h2>
        <div class="showcase-grid">
          <div class="field">
            <label for="showcase-input">고객 검색</label>
            <input id="showcase-input" value="김민수" />
          </div>
          <div class="field">
            <label for="showcase-disabled">비활성 필터</label>
            <select id="showcase-disabled" disabled><option>전체 상태</option></select>
          </div>
        </div>
      </section>

      <section class="showcase-section">
        <h2>상태 배지</h2>
        <div class="showcase-row">
          <StatusBadge status="PAID" />
          <StatusBadge status="PREPARING" />
          <StatusBadge status="SHIPPING" />
          <StatusBadge status="CANCELLED" />
        </div>
      </section>

      <section class="showcase-section">
        <h2>선택</h2>
        <label class="showcase-selection" :class="{ selected }">
          <input v-model="selected" type="checkbox" />
          ORD-1042 주문 선택
        </label>
      </section>
    </div>
  </AppShell>
</template>
