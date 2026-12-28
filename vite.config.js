import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative paths, so the same build works under github.io/<repo>/ and on a domain of its own.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 }, plugins: [react()] })
