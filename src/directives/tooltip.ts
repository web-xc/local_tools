import type { Directive, DirectiveBinding } from 'vue'

let tip: HTMLDivElement | null = null
let current: HTMLElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | undefined

const handlers = new WeakMap<HTMLElement, { enter: () => void; leave: () => void }>()

/** 下拉菜单展开期间抑制提示，避免遮挡选项 */
let suppressed = false
export function setTooltipSuppressed(value: boolean): void {
  suppressed = value
  if (!value) return
  clearTimeout(hideTimer)
  tip?.classList.remove('show')
  current = null
}

function ensureTip(): HTMLDivElement {
  if (tip) return tip
  tip = document.createElement('div')
  tip.className = 'ui-tooltip'
  tip.setAttribute('role', 'tooltip')
  document.body.appendChild(tip)
  return tip
}

function place(el: HTMLElement, text: string): void {
  const node = ensureTip()
  node.textContent = text
  node.style.visibility = 'hidden'
  node.classList.add('show')
  const rect = el.getBoundingClientRect()
  const tipRect = node.getBoundingClientRect()
  let left = rect.left + rect.width / 2 - tipRect.width / 2
  left = Math.max(10, Math.min(left, window.innerWidth - tipRect.width - 10))
  let top = rect.bottom + 8
  const below = top + tipRect.height < window.innerHeight - 8
  if (!below) top = rect.top - tipRect.height - 8
  node.classList.toggle('above', !below)
  node.style.left = `${Math.round(left)}px`
  node.style.top = `${Math.round(top)}px`
  node.style.visibility = 'visible'
}

function show(el: HTMLElement, text: string): void {
  if (!text || suppressed || window.matchMedia('(hover: none)').matches) return
  clearTimeout(hideTimer)
  current = el
  place(el, text)
}

function hide(): void {
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => {
    tip?.classList.remove('show')
    current = null
  }, 60)
}

/** 主动收起当前提示（例如下拉菜单展开时避免遮挡选项） */
export function hideTooltip(): void {
  hide()
}

function read(binding: DirectiveBinding<unknown>): string {
  const value = binding.value
  return typeof value === 'string' ? value : String(value ?? '')
}

export const tooltip: Directive<HTMLElement, unknown> = {
  mounted(el, binding) {
    el.removeAttribute('title')
    el.setAttribute('data-tooltip', read(binding))
    const enter = () => show(el, read(binding))
    handlers.set(el, { enter, leave: hide })
    el.addEventListener('mouseenter', enter)
    el.addEventListener('mouseleave', hide)
    el.addEventListener('focus', enter)
    el.addEventListener('blur', hide)
  },
  updated(el, binding) {
    if (binding.value !== binding.oldValue) {
      el.setAttribute('data-tooltip', read(binding))
      if (current === el) place(el, read(binding))
    }
  },
  unmounted(el) {
    const saved = handlers.get(el)
    if (saved) {
      el.removeEventListener('mouseenter', saved.enter)
      el.removeEventListener('mouseleave', saved.leave)
      el.removeEventListener('focus', saved.enter)
      el.removeEventListener('blur', saved.leave)
    }
    if (current === el) hide()
  },
}
