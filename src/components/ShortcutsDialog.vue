<script setup lang="ts">
import { Keyboard, X } from 'lucide-vue-next'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const groups = [
  {
    title: '笔记',
    items: [
      { keys: ['Ctrl', 'N'], label: '新建笔记' },
      { keys: ['Ctrl', 'S'], label: '立即保存到本机' },
      { keys: ['Ctrl', 'E'], label: '切换预览 / 源码编辑' },
      { keys: ['Ctrl', 'F'], label: '聚焦搜索框' },
      { keys: ['Ctrl', 'Shift', 'P'], label: '置顶 / 取消置顶' },
      { keys: ['Ctrl', 'Shift', 'F'], label: '收藏 / 取消收藏' },
    ],
  },
  {
    title: '笔记本与界面',
    items: [
      { keys: ['Ctrl', 'Shift', 'N'], label: '新建笔记本' },
      { keys: ['Ctrl', '/'], label: '打开 / 关闭快捷键面板' },
      { keys: ['Esc'], label: '关闭侧栏或弹窗' },
    ],
  },
]
</script>

<template>
  <Transition name="dialog">
    <div v-if="open" class="dialog-mask" @click.self="emit('close')">
      <div class="shortcuts-dialog" role="dialog" aria-modal="true" aria-label="快捷键说明">
        <div class="shortcuts-head">
          <div class="shortcuts-title"><Keyboard :size="20" /><h3>键盘快捷键</h3></div>
          <button class="icon-btn" aria-label="关闭" @click="emit('close')"><X :size="17" /></button>
        </div>
        <p class="shortcuts-sub">在 Windows 上使用 Ctrl，Mac 上对应 Command。</p>
        <div class="shortcuts-groups">
          <section v-for="group in groups" :key="group.title" class="shortcuts-group">
            <h4>{{ group.title }}</h4>
            <div v-for="item in group.items" :key="item.label" class="shortcut-row">
              <span>{{ item.label }}</span>
              <span class="shortcut-keys">
                <kbd v-for="key in item.keys" :key="key">{{ key }}</kbd>
              </span>
            </div>
          </section>
        </div>
        <div class="shortcuts-foot">提示：在预览模式直接点击正文即可编辑，所见即所得。</div>
      </div>
    </div>
  </Transition>
</template>
