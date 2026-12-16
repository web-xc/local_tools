<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Check, ChevronDown, NotebookPen } from 'lucide-vue-next'
import { useNotepad } from '../composables/useNotepad'
import { hideTooltip, setTooltipSuppressed } from '../directives/tooltip'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const { state } = useNotepad()

const open = ref(false)
const wrapEl = ref<HTMLElement | null>(null)

const current = computed(
  () => state.notebooks.find((notebook) => notebook.id === props.modelValue)?.name ?? '未分类',
)

function toggle(): void {
  open.value = !open.value
  setTooltipSuppressed(open.value)
  if (open.value) hideTooltip()
}

function select(id: string): void {
  emit('update:modelValue', id)
  open.value = false
  setTooltipSuppressed(false)
  hideTooltip()
}

function onOutsidePointer(event: PointerEvent): void {
  if (!open.value) return
  const target = event.target as Node | null
  if (target && wrapEl.value?.contains(target)) return
  open.value = false
  setTooltipSuppressed(false)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    open.value = false
    setTooltipSuppressed(false)
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePointer)
  document.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onOutsidePointer)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="wrapEl" class="notebook-select">
    <button
      class="notebook-trigger"
      :class="{ open }"
      v-tooltip="'切换笔记本'"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="toggle"
    >
      <NotebookPen :size="15" />
      <span>{{ current }}</span>
      <ChevronDown :size="13" class="sort-caret" />
    </button>
    <transition name="pop">
      <ul v-if="open" class="sort-panel notebook-panel" role="listbox">
        <li v-for="notebook in state.notebooks" :key="notebook.id" role="none">
          <button
            class="sort-option"
            :class="{ active: notebook.id === modelValue }"
            role="option"
            :aria-selected="notebook.id === modelValue"
            @click="select(notebook.id)"
          >
            <Check :size="13" class="sort-check" />
            <span class="group-dot" :style="{ background: notebook.color }" />
            <span>{{ notebook.name }}</span>
          </button>
        </li>
      </ul>
    </transition>
  </div>
</template>
