<div align="center">

# 纸上 · Web 记事本

**纯前端的本地记事本 · 数据只存在你自己的浏览器里**

Vite + Vue 3 + TypeScript · 所见即所得 Markdown · 10 套配色 · 无后端、无账号、不联网

![纸上 · Web 记事本](docs/screenshot.png)

</div>

---

## 这是什么

一个开箱即用的网页记事本：**打开就能写，写完自动存**。

所有笔记、笔记本、标签、主题偏好都保存在浏览器 `localStorage`，刷新、关掉浏览器都不会丢；既不注册账号，也不上传任何服务器。

<p align="center">
  <img src="docs/screenshot-sort.png" width="49%" alt="自定义排序菜单">
  <img src="docs/screenshot-dark.png" width="49%" alt="深色主题">
</p>

---

## 快速开始

### 一键启动（Windows）

双击项目根目录的 **`start.vbs`**：静默在后台启动本地服务（不弹命令行窗口），就绪后自动用默认浏览器打开 <http://127.0.0.1:5173/>。服务已在运行时只会打开浏览器，不会重复启动。

> 该脚本直接调用 `node_modules/vite/bin/vite.js`，首次使用前需已执行过一次 `npm install`。

### 命令行启动

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器
npm run dev

# 3. 打开终端里提示的地址（默认 http://localhost:5173）
```

生产构建：

```bash
npm run build     # vue-tsc 类型检查 + vite 打包，产物在 dist/
npm run preview   # 本地预览打包结果
```

> 构建产物是纯静态文件，把 `dist/` 丢到任意静态服务器（Nginx、Vercel、Netlify 等）即可运行，不需要后端。

---

## 功能

### ✍️ 写作

- **所见即所得**：笔记默认以渲染后的效果呈现，直接点标题或正文就能改，不会看到 `#`、`**` 这类原始符号
- **源码模式**：右上角「源码」一键切到 Markdown 源码，工具栏提供 H1/H2、加粗、斜体、删除线、引用、列表、待办、表格、代码块、链接、日期插入
- **完整 Markdown**：标题、段落、有序/无序列表、任务列表（勾选会回写 `[x]`）、表格、引用、分割线、行内代码、代码块、删除线、链接
- **自动保存**：输入停止 350ms 即写入本地存储，右上角实时显示「保存中 / 已保存」
- **空白草稿不占位**：新建后没写内容就切走，会自动丢弃，不留空笔记；笔记删光会自动补一篇空白待写页

### 🗂 组织

- **笔记本**：新建 / 重命名 / 删除，删除后笔记自动迁移到其他笔记本
- **分组浏览**：「全部笔记」「我的收藏」按笔记本分组显示，带颜色圆点与数量，分组标题可折叠
- **标签**：自由添加、点击标签即筛选
- **搜索**：同时匹配标题、正文与标签
- **排序**：最近编辑 / 创建时间 / 标题排序（自定义下拉菜单，非浏览器原生控件）
- **置顶与收藏**：置顶笔记恒排最前，收藏独立成视图
- **卡片操作常驻**：置顶、收藏、删除三个图标固定在卡片右上角，不依赖鼠标悬浮才出现

### 🎨 外观

- **10 套配色 × 明暗两态**：移植自 Hexo `liquid` 主题——青绿、暖陶、海蓝、森绿、落日、墨灰、天青、琥珀、靛蓝、纸墨，默认靛蓝
- **无高斯模糊**：弹窗遮罩只做轻微压暗，保留通透感与可读性
- **细节动效**：卡片依次入场、视图淡入、面板弹出、按钮按压反馈
- **自定义提示**：只有纯图标按钮才有悬浮提示（应用内美化气泡，不是浏览器原生 `title`），带文字的按钮、导航、笔记本、标签等不再重复提示

### 🧰 输出

- **导出**：整份 JSON 备份、单篇 Markdown、Word（`.doc`）、复制为 Markdown
- **打印**：调用浏览器打印，可直接另存为 PDF
- **导入**：读取 JSON 备份并覆盖当前数据

### 📱 适配

- 桌面端三栏：侧栏 · 笔记列表 · 编辑区
- 窄屏自动切换为抽屉侧栏 + 列表 / 编辑分屏
- 所有折叠状态、主题、配色随本地存储持久化

---

## 快捷键

Windows 用 `Ctrl`，macOS 用 `⌘`。

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl + N` | 新建笔记 |
| `Ctrl + Shift + N` | 新建笔记本 |
| `Ctrl + S` | 立即保存到本机 |
| `Ctrl + F` | 聚焦搜索框 |
| `Ctrl + E` | 切换预览 / 源码编辑 |
| `Ctrl + Shift + P` | 置顶 / 取消置顶 |
| `Ctrl + Shift + F` | 收藏 / 取消收藏 |
| `Ctrl + /` | 打开快捷键面板 |
| `Esc` | 关闭侧栏、弹窗或下拉菜单 |

---

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 框架 | Vue 3.5（`<script setup>` + Composition API） |
| 语言 | TypeScript 6（`strict`，`vue-tsc` 类型检查） |
| 构建 | Vite 8 |
| 路由 / 状态 | 无（单页应用，状态集中在 `useNotepad` composable） |
| 图标 | lucide-vue-next |
| Markdown | marked（渲染）+ DOMPurify（XSS 过滤）+ 自研 `htmlToMarkdown` 回写 |
| 存储 | 浏览器 localStorage（键名 `vue-notepad:v6`，350ms 防抖写入） |

---

## 目录结构

```
start.vbs                  一键静默启动本地服务（Windows 双击）
src/
├─ components/
│  ├─ NoteSidebar.vue      侧栏：笔记本、标签、配色、备份
│  ├─ NoteList.vue         笔记列表：搜索、排序、分组、卡片
│  ├─ NoteEditor.vue       编辑区：所见即所得 / 源码、工具栏、导出
│  ├─ NotebookPicker.vue   笔记本选择（自定义下拉）
│  ├─ ConfirmDialog.vue    应用内确认弹窗
│  └─ ShortcutsDialog.vue  快捷键面板
├─ composables/
│  ├─ useNotepad.ts        数据层：状态、持久化、导入导出
│  └─ useConfirm.ts        全局确认弹窗
├─ directives/tooltip.ts   自定义悬浮提示指令
├─ utils/
│  ├─ markdown.ts          渲染与 HTML→Markdown 回写
│  └─ format.ts            日期、字数、摘要
├─ types.ts                类型定义与配色表
└─ style.css               配色变量层 + 组件样式
```

---

## 数据与隐私

- 所有内容保存在浏览器 `localStorage`，**不会发送到任何服务器**
- 清除浏览器站点数据会一并清空笔记，重要内容请用「导出备份」留存 JSON
- 导入旧版备份时，历史上已进回收站的笔记会被自动跳过，其余内容完整恢复

---

## License

MIT
