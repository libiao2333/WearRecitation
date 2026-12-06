import { recitationManager } from '/common/recitationManager'

export default {
  onCreate() {
    console.info('古诗词检索 onCreate')
    // 应用启动即开始异步加载数据，等用户进入页面时通常已就绪
    recitationManager.load()
  },
  onShow() {
    console.info('古诗词检索 onShow')
  },
  onHide() {
    console.info('古诗词检索 onHide')
  },
  onDestroy() {
    console.info('古诗词检索 onDestroy')
  },
  onError() {
    console.log('古诗词检索 onError')
  },
}
