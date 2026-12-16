<script setup lang="ts">
import { onUnmounted, watch } from 'vue'
import { AlertTriangle } from 'lucide-vue-next'
import { useConfirm } from '../composables/useConfirm'

const { dialog, settle } = useConfirm()

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') settle(false)
  if (event.key === 'Enter') settle(true)
}

watch(() => dialog.visible, (visible) => {
  if (visible) window.addEventListener('keydown', onKeydown)
  else window.removeEventListener('keydown', onKeydown)
})

onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Transition name="dialog">
    <div v-if="dialog.visible" class="dialog-mask" @click.self="settle(false)">
      <div class="confirm-dialog" role="dialog" aria-modal="true" :aria-label="dialog.title">
        <div class="dialog-icon" :class="{ danger: dialog.danger }"><AlertTriangle :size="20" /></div>
        <h3>{{ dialog.title }}</h3>
        <p>{{ dialog.message }}</p>
        <div class="dialog-actions">
          <button class="dialog-btn ghost" @click="settle(false)">{{ dialog.cancelText }}</button>
          <button class="dialog-btn" :class="dialog.danger ? 'danger' : 'primary'" @click="settle(true)">{{ dialog.confirmText }}</button>
        </div>
      </div>
    </div>
  </Transition>
</template>
