export const menuRoutes = [
  { path: 'home', name: 'SystemHome', component: () => import('@/views/HomeView.vue'), meta: { title: '首页' } },
  { path: 'map/favorites', name: 'MapFavorites', component: () => import('@/views/Map/favorite/MapFavoritesView.vue'), meta: { title: '地点收藏' } },
  { path: 'map/typhoon', name: 'MapTyphoon', component: () => import('@/views/Map/typhoon/MapTyphoonView.vue'), meta: { title: '台风预测' } },
  { path: 'life/todo', name: 'LifeTodo', component: () => import('@/views/Life/Todo/TodoView.vue'), meta: { title: '待办清单' } },
  { path: 'life/ledger', name: 'LifeLedger', component: () => import('@/views/Life/Ledger/LedgerView.vue'), meta: { title: '记账' } },
  { path: 'life/weather', name: 'LifeWeather', component: () => import('@/views/Life/Weather/WeatherView.vue'), meta: { title: '天气助手' } },
  { path: 'community/developer', name: 'DeveloperCommunity', component: () => import('@/views/Community/DeveloperCommunityView.vue'), meta: { title: '开发者社区' } },
  { path: 'community/public', name: 'PublicCommunity', component: () => import('@/views/Community/PublicCommunityView.vue'), meta: { title: '公共社区' } },
  { path: 'system/roles', name: 'SystemRoleManagement', component: () => import('@/views/System/Role/RoleManagementView.vue'), meta: { title: '角色管理' } },
  { path: 'system/settings', name: 'SystemSettings', component: () => import('@/views/System/Settings/SystemSettingsView.vue'), meta: { title: '系统设置' } },
  { path: 'system/scheduled-tasks', name: 'ScheduledTasks', component: () => import('@/views/System/ScheduledTask/ScheduledTaskView.vue'), meta: { title: '定时任务' } },
  { path: 'notice/list', name: 'AnnouncementList', component: () => import('@/views/Announcement/AnnouncementListView.vue'), meta: { title: '公告列表' } },
  { path: 'notice/manage', name: 'AnnouncementManage', component: () => import('@/views/Announcement/AnnouncementManageView.vue'), meta: { title: '公告管理' } },
  { path: 'notify/settings', name: 'NotifySettings', component: () => import('@/views/Notify/NotifySettingsView.vue'), meta: { title: '通知设置' } },
  { path: 'notify/subscriptions', name: 'MessageSubscriptionManage', component: () => import('@/views/Notify/MessageSubscriptionManageView.vue'), meta: { title: '消息订阅管理' } },
  { path: 'notify/templates', name: 'MessageTemplateManage', component: () => import('@/views/Notify/MessageTemplateManageView.vue'), meta: { title: '消息模板管理' } },
  { path: 'notify/inbox', name: 'InboxMessages', component: () => import('@/views/Notify/InboxMessageView.vue'), meta: { title: '站内信' } }
]

export const registeredMenuPaths = new Set(menuRoutes.map(route => `/${route.path}`))
