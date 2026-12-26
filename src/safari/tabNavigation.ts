// Safari 可能把由页面打开的同站标签留在原进程中。只接管站内浏览链接，
// 保留登录、下载、外站和依赖 opener 的窗口原有的打开方式。
const TAB_HOSTS = new Set([
  'www.bilibili.com',
  'search.bilibili.com',
  'space.bilibili.com',
  't.bilibili.com',
])

export function resolveSafariTabUrl(value: string, base?: string): string | undefined {
  if (!value || !value.trim() || value.trimStart().startsWith('#'))
    return

  try {
    const url = new URL(value, base)
    if (url.protocol === 'https:' && TAB_HOSTS.has(url.hostname) && !url.port && !url.username && !url.password)
      return url.href
  }
  catch {
    // 非网页链接交给原有导航逻辑处理。
  }
}

export function isPlainLinkClick(event: MouseEvent): boolean {
  return event.isTrusted && event.cancelable && !event.defaultPrevented && event.button === 0
    && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey
}

export function safariTabLink(event: MouseEvent): string | undefined {
  if (!isPlainLinkClick(event))
    return

  const link = event.composedPath().find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement)
  if (!link || link.target.toLowerCase() !== '_blank' || link.hasAttribute('download')
    || link.rel.toLowerCase().split(/\s+/).includes('opener')) {
    return
  }

  return resolveSafariTabUrl(link.getAttribute('href') ?? '', link.baseURI)
}
