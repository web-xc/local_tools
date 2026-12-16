import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // 使用相对路径，产物可同时用于根目录与子目录（如 GitHub Pages 的 /local_tools/）
  base: './',
  plugins: [vue()],
})
