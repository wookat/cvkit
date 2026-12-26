import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  root: 'web',
  publicDir: '../public',   // 直引仓库根 public/（皮肤 CSS / 静态 WebP 封面 / 字体 / 模板 seeds）
  plugins: [react(), tailwindcss()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'vendor-milkdown', test: /node_modules[\\/](@milkdown|prosemirror-|remark-|unified|mdast-|micromark|unist-)/, priority: 25 },
            { name: 'vendor-ui', test: /node_modules[\\/](@base-ui|@floating-ui|lucide-react|react-resizable-panels|sonner|cmdk)[\\/]/, priority: 22 },
            { name: 'vendor-cm', test: /node_modules[\\/](@codemirror|@uiw[\\/]react-codemirror|@lezer)/, priority: 20 },
            { name: 'vendor-dnd', test: /node_modules[\\/]@dnd-kit[\\/]/, priority: 15 },
            { name: 'catalog-data', test: /features[\\/]templates[\\/]catalog\.json/, priority: 10 },
          ],
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8788', changeOrigin: true },
      '/i/': { target: 'http://localhost:8788', changeOrigin: true },
    },
  },
})
