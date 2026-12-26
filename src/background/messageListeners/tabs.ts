import type { Tabs } from 'webextension-polyfill'
import browser from 'webextension-polyfill'

import { resolveSafariTabUrl } from '~/safari/tabNavigation'
import { onMessage } from '~/utils/messaging'

interface Message {
  contentScriptQuery: string
  url?: string
  [key: string]: any
}

export enum TABS_MESSAGE {
  OPEN_LINK_IN_BACKGROUND = 'openLinkInBackground',
  OPEN_SAFARI_TAB = 'openSafariTab',
  GET_OPEN_BILIBILI_TAB_URLS = 'getOpenBilibiliTabUrls',
}

async function createTab(url: string | undefined, active: boolean, sender?: browser.Runtime.MessageSender) {
  let windowId = sender?.tab?.windowId
  let index = sender?.tab?.index

  if (windowId === undefined || index === undefined) {
    const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true })
    windowId ??= activeTab?.windowId
    index ??= activeTab?.index
  }

  const createProps: Tabs.CreateCreatePropertiesType = { url, active }
  if (windowId !== undefined)
    createProps.windowId = windowId

  if (index !== undefined)
    createProps.index = index + 1

  return browser.tabs.create(createProps)
}

async function handleMessage(data: Message, sender?: browser.Runtime.MessageSender) {
  if (data.contentScriptQuery === TABS_MESSAGE.OPEN_LINK_IN_BACKGROUND) {
    const url = data.url?.startsWith('//') ? `https:${data.url}` : data.url
    return createTab(url, false, sender)
  }
}

export function setupTabMsgListeners() {
  onMessage(TABS_MESSAGE.OPEN_LINK_IN_BACKGROUND, handleMessage)
  if (__SAFARI__) {
    onMessage(TABS_MESSAGE.OPEN_SAFARI_TAB, async (value: unknown, sender) => {
      const url = typeof value === 'string' && resolveSafariTabUrl(value)
      if (!url || !sender?.tab)
        return false
      await createTab(url, true, sender)
      return true
    })
  }

  onMessage(TABS_MESSAGE.GET_OPEN_BILIBILI_TAB_URLS, async () => {
    const tabs = await browser.tabs.query({ url: '*://*.bilibili.com/*' })
    return tabs.map(tab => tab.url).filter((url): url is string => Boolean(url))
  })
}
