/// <reference types="vitest/config" />
// 本库以源码形态分发,不单独构建;此配置只用于运行库自身的测试。
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', setupFiles: ['./vitest.setup.ts'], globals: true },
})
