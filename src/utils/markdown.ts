import DOMPurify from 'dompurify'
import { marked } from 'marked'

marked.setOptions({ gfm: true, breaks: true })

let hookInstalled = false
function ensureHook(): void {
  if (hookInstalled) return
  hookInstalled = true
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    const el = node as Element
    if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'checkbox') {
      el.removeAttribute('disabled')
      el.classList.add('task-check')
    }
  })
}

/** Markdown → 安全的 HTML，供预览 / 所见即所得编辑使用 */
export function renderMarkdown(source: string): string {
  ensureHook()
  const html = marked.parse(source, { async: false, gfm: true, breaks: true }) as string
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ['input'],
    ADD_ATTR: ['class', 'type', 'checked', 'align', 'target', 'rel'],
  })
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function inlineHtml(text: string): string {
  const escaped = escapeHtml(text)
  return escaped
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
}

/** contenteditable 中的 HTML → Markdown */
export function htmlToMarkdown(root: HTMLElement): string {
  function inline(nodes: NodeListOf<ChildNode> | ChildNode[]): string {
    let out = ''
    Array.from(nodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        out += node.textContent ?? ''
        return
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return
      const el = node as HTMLElement
      const tag = el.tagName.toLowerCase()
      const children = inline(el.childNodes)
      if (tag === 'br') out += '\n'
      else if (tag === 'strong' || tag === 'b') out += `**${children}**`
      else if (tag === 'em' || tag === 'i') out += `*${children}*`
      else if (tag === 'del' || tag === 'strike' || tag === 's') out += `~~${children}~~`
      else if (tag === 'code') out += `\`${el.textContent ?? ''}\``
      else if (tag === 'a') out += `[${children}](${el.getAttribute('href') ?? ''})`
      else if (tag === 'img') out += `![${el.getAttribute('alt') ?? ''}](${el.getAttribute('src') ?? ''})`
      else if (tag === 'input' && (el as HTMLInputElement).type === 'checkbox') {
        out += `[${(el as HTMLInputElement).checked ? 'x' : ' '}] `
      } else out += children
    })
    return out
  }

  function block(el: HTMLElement): string {
    const tag = el.tagName.toLowerCase()
    if (/^h[1-6]$/.test(tag)) return `${'#'.repeat(Number(tag[1]))} ${inline(el.childNodes)}\n\n`
    if (tag === 'p' || tag === 'div' || tag === 'section') return `${inline(el.childNodes)}\n\n`
    if (tag === 'blockquote') return `> ${inline(el.childNodes).trim().replace(/\n/g, '\n> ')}\n\n`
    if (tag === 'pre') return `\`\`\`\n${el.textContent ?? ''}\n\`\`\`\n\n`
    if (tag === 'hr') return '---\n\n'
    if (tag === 'ul' || tag === 'ol') {
      const ordered = tag === 'ol'
      let list = ''
      Array.from(el.children).forEach((child, index) => {
        const li = child as HTMLElement
        if (li.tagName.toLowerCase() !== 'li') return
        const checkbox = li.querySelector('input[type="checkbox"]') as HTMLInputElement | null
        if (checkbox) {
          list += `- [${checkbox.checked ? 'x' : ' '}] ${inline(li.childNodes).replace(/^\[[ x]\]\s*/, '')}\n`
        } else {
          list += `${ordered ? `${index + 1}.` : '-'} ${inline(li.childNodes)}\n`
        }
      })
      return `${list}\n`
    }
    if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.children).map((cell) => inline(cell.childNodes).trim()).join(' | '),
      )
      if (!rows.length) return ''
      const head = rows[0]
      const divider = head.split(' | ').map(() => '---').join(' | ')
      return `${head}\n${divider}\n${rows.slice(1).join('\n')}\n\n`
    }
    return `${inline(el.childNodes)}\n\n`
  }

  let result = ''
  Array.from(root.childNodes).forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ''
      if (text.trim()) result += `${text}\n\n`
      return
    }
    if (node.nodeType === Node.ELEMENT_NODE) result += block(node as HTMLElement)
  })
  return result.replace(/\n{3,}/g, '\n\n').trim()
}

/** 轻量内联解析器：让所见即所得编辑时输入 **x** 等能立即渲染 */
export function transformInline(text: string): string {
  return inlineHtml(text)
}
