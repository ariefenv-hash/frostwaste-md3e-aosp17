import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // Pages 部署在项目子路径，资源一律相对化（源码入口不动）
    base: './',
    plugins: [react(), tailwindcss()],
  };
});
