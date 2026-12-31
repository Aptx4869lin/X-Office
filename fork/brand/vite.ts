import type { UserConfig } from 'electron-vite'
import type { Plugin } from 'vite'
import { rebrand } from './rebrand.cjs'

const TEXT_SOURCE = /\.(?:[cm]?[jt]sx?|json|md)(?:\?|$)/

/** Renames the product in every source file and page as it is bundled. */
export function brandPlugin(): Plugin {
  return {
    name: 'fork-brand',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('/node_modules/') || !TEXT_SOURCE.test(id)) return null
      const renamed = rebrand(code)
      return renamed === code ? null : { code: renamed, map: null }
    },
    transformIndexHtml: { order: 'pre', handler: rebrand },
  }
}

interface Section {
  plugins?: unknown[]
}

/** electron-vite's defineConfig, with the plugin added to the main, preload and renderer builds. */
export function defineConfig(config: UserConfig): UserConfig {
  for (const section of [config.main, config.preload, config.renderer] as (Section | undefined)[]) {
    if (section) section.plugins = [brandPlugin(), ...(section.plugins ?? [])]
  }
  return config
}
