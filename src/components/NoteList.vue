<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  Check, ChevronDown, FilePlus2, Menu, PanelLeftClose, PanelLeftOpen,
  Pin, Search, Star, Trash2, X,
} from 'lucide-vue-next'
import { useNotepad } from '../composables/useNotepad'
import { hideTooltip, setTooltipSuppressed } from '../directives/tooltip'
import { formatDate, plainExcerpt } from '../utils/format'
import type { Note } from '../types'

const props = defineProps<{
  notes: Note[]
  activeId: string | null
  title: string
  total: number
  modelValue: string
  sort: 'updated' | 'created' | 'title'
  grouped: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:sort': [value: 'updated' | 'created' | 'title']
  select: [id: string]
  'open-menu': []
  created: []
  'select-tag': [tag: string]
  notify: [message: string]
}>()

const { state, deleteNote, toggleGroup, updateNote, toggleListCollapsed } = useNotepad()

const isMobile = ref(false)
let mediaQuery: MediaQueryList | undefined
function syncMedia(event: MediaQueryList | MediaQueryListEvent): void {
  isMobile.value = event.matches
}
onMounted(() => {
  mediaQuery = window.matchMedia('(max-width: 900px)')
  syncMedia(mediaQuery)
  mediaQuery.addEventListener('change', syncMedia)
  document.addEventListener('pointerdown', onOutsidePointer)
  document.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  mediaQuery?.removeEventListener('change', syncMedia)
  document.removeEventListener('pointerdown', onOutsidePointer)
  document.removeEventListener('keydown', onKeydown)
})

/* ---------- 自定义排序菜单（不使用原生 select） ---------- */
type SortMode = 'updated' | 'created' | 'title'

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: 'updated', label: '最近编辑' },
  { value: 'created', label: '创建时间' },
  { value: 'title', label: '标题排序' },
]

const sortOpen = ref(false)
const sortMenuEl = ref<HTMLElement | null>(null)

const sortLabel = computed(
  () => SORT_OPTIONS.find((option) => option.value === props.sort)?.label ?? '最近编辑',
)

function toggleSortMenu(): void {
  sortOpen.value = !sortOpen.value
  setTooltipSuppressed(sortOpen.value)
}

function chooseSort(value: SortMode): void {
  emit('update:sort', value)
  sortOpen.value = false
  setTooltipSuppressed(false)
  hideTooltip()
}

function onOutsidePointer(event: PointerEvent): void {
  if (!sortOpen.value) return
  const target = event.target as Node | null
  if (target && sortMenuEl.value?.contains(target)) return
  sortOpen.value = false
  setTooltipSuppressed(false)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && sortOpen.value) {
    sortOpen.value = false
    setTooltipSuppressed(false)
  }
}

const collapsed = computed(() => state.listCollapsed && !isMobile.value)

interface NoteGroup {
  id: string
  name: string
  color: string
  notes: Note[]
}

const groups = computed<NoteGroup[]>(() => {
  if (!props.grouped) return []
  return state.notebooks
    .map((notebook) => ({
      id: notebook.id,
      name: notebook.name,
      color: notebook.color,
      notes: props.notes.filter((note) => note.notebookId === notebook.id),
    }))
    .filter((group) => group.notes.length > 0)
})

function isCollapsed(id: string): boolean {
  return Boolean(state.collapsedGroups[id])
}

function confirmDelete(note: Note, event: Event): void {
  event.stopPropagation()
  deleteNote(note.id)
  emit('notify', '笔记已删除')
}

function stopAndRun(event: Event, action: () => void): void {
  event.stopPropagation()
  action()
}
</script>

<template>
  <section class="note-list" :class="{ collapsed }">
    <template v-if="!collapsed">
      <header class="list-header">
        <div class="list-title-row">
          <button class="icon-btn mobile-only" v-tooltip="'打开菜单'" @click="emit('open-menu')"><Menu :size="19" /></button>
          <h1>{{ title }}</h1>
          <span class="count-badge">{{ total }}</span>
          <button class="icon-btn list-add" v-tooltip="'新建笔记  Ctrl + N'" @click="emit('created')"><FilePlus2 :size="17" /></button>
          <button class="icon-btn list-collapse desktop-only" v-tooltip="'折叠笔记列表'" @click="toggleListCollapsed">
            <PanelLeftClose :size="17" />
          </button>
        </div>
        <div class="search-box">
          <Search :size="16" />
          <input
            :value="modelValue"
            type="search"
            placeholder="搜索标题、正文或标签…"
            @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
          />
          <button v-if="modelValue" class="icon-btn" v-tooltip="'清除搜索'" @click="emit('update:modelValue', '')"><X :size="15" /></button>
        </div>
        <div class="list-subrow">
          <span>{{ notes.length }} 篇笔记</span>
          <div ref="sortMenuEl" class="sort-menu">
            <button
              class="sort-trigger"
              :class="{ open: sortOpen }"
              v-tooltip="'排序方式'"
              :aria-expanded="sortOpen"
              aria-haspopup="listbox"
              @click="toggleSortMenu"
            >
              <span>{{ sortLabel }}</span>
              <ChevronDown :size="13" class="sort-caret" />
            </button>
            <transition name="pop">
              <ul v-if="sortOpen" class="sort-panel" role="listbox">
                <li v-for="option in SORT_OPTIONS" :key="option.value" role="none">
                  <button
                    class="sort-option"
                    :class="{ active: option.value === sort }"
                    role="option"
                    :aria-selected="option.value === sort"
                    @click="chooseSort(option.value)"
                  >
                    <Check :size="13" class="sort-check" />
                    <span>{{ option.label }}</span>
                  </button>
                </li>
              </ul>
            </transition>
          </div>
        </div>
      </header>

      <div class="list-scroll">
        <!-- 分组视图：全部笔记 / 我的收藏 -->
        <template v-if="grouped">
          <div v-for="group in groups" :key="group.id" class="note-group">
            <button class="group-header" v-tooltip="isCollapsed(group.id) ? `展开 ${group.name}` : `折叠 ${group.name}`" @click="toggleGroup(group.id)">
              <ChevronDown :size="14" class="group-caret" :class="{ collapsed: isCollapsed(group.id) }" />
              <span class="group-dot" :style="{ background: group.color }" />
              <span class="group-name">{{ group.name }}</span>
              <span class="group-line" />
              <span class="group-count">{{ group.notes.length }}</span>
            </button>
            <div v-if="!isCollapsed(group.id)" class="group-notes">
              <div
                v-for="note in group.notes"
                :key="note.id"
                class="note-card"
                :class="{ active: note.id === activeId }"
                role="button"
                tabindex="0"
                @click="emit('select', note.id)"
                @keydown.enter.prevent="emit('select', note.id)"
              >
                <div class="card-top">
                  <h3>{{ note.title || '未命名笔记' }}</h3>
                  <Pin v-if="note.pinned" :size="11" class="pin-mark" />
                  <Star v-if="note.favorite" :size="11" class="fav-mark" />
                </div>
                <p class="card-excerpt">{{ plainExcerpt(note.content, 80) }}</p>
                <div class="card-bottom">
                  <div class="card-tags">
                    <button
                      v-for="tag in note.tags.slice(0, 2)"
                      :key="tag"
                      class="mini-tag"
                      @click.stop="emit('select-tag', tag)"
                    ># {{ tag }}</button>
                  </div>
                  <span class="card-time">{{ formatDate(note.updatedAt) }}</span>
                </div>
                <div class="card-actions">
                  <button :class="{ on: note.pinned }" v-tooltip="note.pinned ? '取消置顶' : '置顶笔记'" @click="stopAndRun($event, () => updateNote(note.id, { pinned: !note.pinned }, false))"><Pin :size="13" /></button>
                  <button :class="{ on: note.favorite }" v-tooltip="note.favorite ? '取消收藏' : '收藏笔记'" @click="stopAndRun($event, () => updateNote(note.id, { favorite: !note.favorite }, false))"><Star :size="13" /></button>
                  <button class="danger" v-tooltip="'删除笔记'" @click="confirmDelete(note, $event)"><Trash2 :size="13" /></button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="!groups.length" class="empty-list">
            <div class="empty-illustration"><Search :size="24" /></div>
            <strong>没有匹配的笔记</strong>
            <p>换个关键词试试，或新建一篇笔记</p>
          </div>
        </template>

        <!-- 平铺视图：单个笔记本 -->
        <template v-else>
          <div
            v-for="note in notes"
            :key="note.id"
            class="note-card"
            :class="{ active: note.id === activeId }"
            role="button"
            tabindex="0"
            @click="emit('select', note.id)"
            @keydown.enter.prevent="emit('select', note.id)"
          >
            <div class="card-top">
              <h3>{{ note.title || '未命名笔记' }}</h3>
              <Pin v-if="note.pinned" :size="11" class="pin-mark" />
              <Star v-if="note.favorite" :size="11" class="fav-mark" />
            </div>
            <p class="card-excerpt">{{ plainExcerpt(note.content, 80) }}</p>
            <div class="card-bottom">
              <div class="card-tags">
                <button
                  v-for="tag in note.tags.slice(0, 2)"
                  :key="tag"
                  class="mini-tag"
                  @click.stop="emit('select-tag', tag)"
                ># {{ tag }}</button>
              </div>
              <span class="card-time">{{ formatDate(note.updatedAt) }}</span>
            </div>
            <div class="card-actions">
              <button :class="{ on: note.pinned }" v-tooltip="note.pinned ? '取消置顶' : '置顶笔记'" @click="stopAndRun($event, () => updateNote(note.id, { pinned: !note.pinned }, false))"><Pin :size="13" /></button>
              <button :class="{ on: note.favorite }" v-tooltip="note.favorite ? '取消收藏' : '收藏笔记'" @click="stopAndRun($event, () => updateNote(note.id, { favorite: !note.favorite }, false))"><Star :size="13" /></button>
              <button class="danger" v-tooltip="'删除笔记'" @click="confirmDelete(note, $event)"><Trash2 :size="13" /></button>
            </div>
          </div>

          <div v-if="!notes.length" class="empty-list">
            <div class="empty-illustration"><FilePlus2 :size="24" /></div>
            <strong>{{ modelValue ? '没有匹配的笔记' : '这里还没有笔记' }}</strong>
            <p>{{ modelValue ? '试试其他关键词' : '点击「新建笔记」开始记录想法' }}</p>
          </div>
        </template>
      </div>
    </template>

    <div v-else class="list-rail">
      <button class="rail-icon" v-tooltip="'展开笔记列表'" @click="toggleListCollapsed"><PanelLeftOpen :size="17" /></button>
      <span class="rail-title">{{ title }}</span>
      <span class="rail-count">{{ total }}</span>
    </div>
  </section>
</template>
