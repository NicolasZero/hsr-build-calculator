import path from "path"
import {
  defineConfig
  // , type PluginOption 
} from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
// import { visualizer } from 'rollup-plugin-visualizer'
import tailwindcss from '@tailwindcss/vite'
import babel from '@rolldown/plugin-babel'

const compilerPreset = reactCompilerPreset();

compilerPreset.rolldown.filter ??= {}
compilerPreset.rolldown.filter.id = {
  exclude: [
    'src/utils/**',
    'src/const/**',
  ],
}


// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss()
    // visualizer({ filename: 'report.html' }) as PluginOption,
  ],
  server: {
    watch: {
      ignored: [
        path.resolve(import.meta.dirname, "./docs/**")
      ]
    }
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    }
  }
})
