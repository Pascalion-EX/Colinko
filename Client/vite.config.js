import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { SERVER_URI = 'http://127.0.0.1:5000' } = loadEnv(mode, process.cwd(), 'SERVER_URI')

  return {
    plugins: [react(), tailwindcss(), babel({ presets: [reactCompilerPreset()] })],
    server: {
      proxy: {
        '/api': SERVER_URI,
      },
    },
  }
})
