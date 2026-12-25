import { existsSync, readFileSync } from 'node:fs'

import { isSafari, r } from './utils'

// 只有页面钩子需要在 document_start 同步执行。由 tsup 嵌入轻量入口，
// 避免把 Vue 和整套界面样式交给 Safari 反复注入。
export function readSafariInjectSource(): string {
  if (!isSafari)
    return ''

  const injectPath = r('extension-safari/dist/contentScripts/inject.global.js')
  if (!existsSync(injectPath))
    throw new Error(`Missing Safari page script: ${injectPath}. Run build:inject before build:bg.`)
  return readFileSync(injectPath, 'utf8')
}
