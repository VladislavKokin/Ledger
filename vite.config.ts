import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'
import svgr from 'vite-plugin-svgr'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    svgr(),
  ],
  ssr: { external: ['vite'] },
  build: isSsrBuild ? {
    outDir: 'dist/server',
    copyPublicDir: false,
    rolldownOptions: {
      input: { server: 'server.ts', 'entry-server': 'src/entry-server.tsx' },
    },
  } : {
    outDir: 'dist/client',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/ },
          ],
        },
      },
    },
  },
}))
