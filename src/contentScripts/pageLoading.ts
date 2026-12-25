import { BEWLY_MOUNTED } from '../constants/globalEvents'
import { isInBilibiliLiveContext } from '../utils/bilibiliLive'
import { stripBilibiliLocalePathname } from '../utils/bilibiliLocale'

export interface PageLoadingGuard {
  revealHomepage: () => void
  dispose: () => void
  shortcuts?: Record<'keydown' | 'keypress' | 'keyup', (event: KeyboardEvent) => void>
}

// 独立的小入口先于主包执行，不导入 Vue、设置或页面组件。
const loadingGlobal = globalThis as typeof globalThis & {
  __BEWLYCAT_PAGE_LOADING__?: PageLoadingGuard
}

if (!loadingGlobal.__BEWLYCAT_PAGE_LOADING__ && !/Electron/i.test(navigator.userAgent) && !isInBilibiliLiveContext()) {
  const isHomepage = window === window.top
    && /^(?:www\.)?bilibili\.com$/.test(location.hostname)
    && ['/', '/index.html'].includes(stripBilibiliLocalePathname(location.pathname))
  const homepageStyle = document.createElement('style')
  const headerStyle = document.createElement('style')
  // 保留原站布局测量；设置读取完成后，原版首页立即恢复显示。
  if (isHomepage) {
    // Safari 会在后台暂停透明度过渡。只遮住原站内容，始终让挂载在 body 的插件可见。
    homepageStyle.textContent = __SAFARI__
      ? 'html > body > :is(#app, #i_cecream, .home-redesign-base, .bilibili-gate-root) { visibility: hidden !important; }'
      : 'html > body { opacity: 0 !important; pointer-events: none !important; transition: none !important; }'
  }
  headerStyle.textContent = '.bili-header, #biliMainHeader, .header-channel, .bili-header-channel-panel { visibility: hidden !important; }'

  let disposed = false
  let homepageRevealed = false
  let timeout: ReturnType<typeof setTimeout>
  const observer = new MutationObserver(start)
  const guard: PageLoadingGuard = {
    revealHomepage: () => {
      homepageRevealed = true
      homepageStyle.remove()
    },
    dispose,
  }

  function start() {
    if (disposed || !document.documentElement)
      return
    observer.disconnect()
    if (isHomepage && !homepageRevealed)
      document.documentElement.append(homepageStyle)
    document.documentElement.append(headerStyle)
    if (__SAFARI__)
      void startSafari()
  }

  async function startSafari() {
    // 保持捕获监听器早于 B 站注册。主模块就绪后再接入快捷键处理器。
    for (const type of ['keydown', 'keypress', 'keyup'] as const)
      window.addEventListener(type, event => guard.shortcuts?.[type](event), true)

    try {
      const script = document.createElement('script')
      script.textContent = __SAFARI_INJECT_SOURCE__
      ;(document.head || document.documentElement).appendChild(script)
      script.remove()

      await import(browser.runtime.getURL('dist/contentScripts/index.global.js'))
    }
    catch (error) {
      dispose()
      console.error('[BewlyCat] Safari 内容脚本加载失败:', error)
    }
  }

  function dispose() {
    disposed = true
    observer.disconnect()
    homepageStyle.remove()
    headerStyle.remove()
    clearTimeout(timeout)
    window.removeEventListener(BEWLY_MOUNTED, dispose)
  }

  loadingGlobal.__BEWLYCAT_PAGE_LOADING__ = guard
  // 主包、设置读取或挂载失败时自动恢复原站，避免永久白屏。
  timeout = setTimeout(dispose, __SAFARI__ ? 1500 : 8000)
  window.addEventListener(BEWLY_MOUNTED, dispose, { once: true })
  observer.observe(document, { childList: true })
  start()
}
