import browser from 'webextension-polyfill'

import { TABS_MESSAGE } from '~/background/messageListeners/tabs'
import { resolveSafariTabUrl, safariTabLink } from '~/safari/tabNavigation'
import { sendMessage } from '~/utils/messaging'

async function openSafariTab(url: string) {
  try {
    // 创建标签不可重复提交。只发送一次，避免重试打开两个视频。
    if (await browser.runtime.sendMessage({ type: TABS_MESSAGE.OPEN_SAFARI_TAB, data: url }))
      return
  }
  catch (error) {
    console.warn('[BewlyCat] Safari 新标签创建失败，回退到网页导航', error)
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function openLinkToNewTab(url: string, features: '' | 'noopener' | 'noopener,noreferrer' = '') {
  if (__SAFARI__) {
    const target = resolveSafariTabUrl(url, document.baseURI)
    if (target) {
      void openSafariTab(target)
      return
    }
  }
  window.open(url, '_blank', features)
}

export function handleSafariTabClick(event: MouseEvent) {
  const url = safariTabLink(event)
  if (url) {
    event.preventDefault()
    void openSafariTab(url)
  }
}

export function getOpenBilibiliTabUrls(): Promise<string[]> {
  return sendMessage(TABS_MESSAGE.GET_OPEN_BILIBILI_TAB_URLS)
}

export async function openLinkInBackground(url: string) {
  try {
    await sendMessage(TABS_MESSAGE.OPEN_LINK_IN_BACKGROUND, {
      contentScriptQuery: TABS_MESSAGE.OPEN_LINK_IN_BACKGROUND,
      url,
    })
  }
  catch (error) {
    console.error('Failed to open link in background:', error)
  }
}
