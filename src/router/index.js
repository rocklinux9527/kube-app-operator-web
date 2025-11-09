import Vue from 'vue'
import Router from 'vue-router'
import { getToken } from '@/utils/auth'

import Login from '@/components/Login.vue'
import UserList from '@/components/UserList.vue'
import ApprovalList from '@/components/ApprovalList.vue'
import ApprovalFlow from '@/components/ApprovalFlow.vue'
import ResourceQuery from '@/components/ResourceQuery.vue'
import App from '@/components/App.vue'
import Template from '@/components/Template.vue'

Vue.use(Router)

const routes = [
    { path: '/login', name: 'Login', component: Login, meta: { public: true } },
    { path: '/', redirect: '/login' },
    { path: '/users', name: 'UserList', component: UserList },
    { path: '/ResourceQuery', name: 'ResourceQuery', component: ResourceQuery },
    { path: '/Approvals', name: 'ApprovalList', component: ApprovalList },
    { path: '/Approval/:request_id', name: 'ApprovalFlow', component: ApprovalFlow, props: true },
    { path: '/App', name: 'App', component: App },
    { path: '/Template', name: 'Template', component: Template },
    { path: '*', redirect: '/login' }
]

const router = new Router({
    mode: 'history', 
    routes,
    scrollBehavior: () => ({ x: 0, y: 0 })
})

router.beforeEach((to, from, next) => {
    const token = getToken()
    console.log('[Router Guard]', { from: from.path, to: to.path, token })

    if (to.meta && to.meta.public) {
        if (to.path === '/login' && token) {
            return next({ path: '/users', replace: true })
        }
        return next()
    }

    if (!token) {
        if (to.path !== '/login') {
            return next({ path: '/login', replace: true, query: { redirect: to.fullPath } })
        }
        return next()
    }

    next()
})

export default router
