// src/api/kube.js
import request from '@/utils/request'

export function get_deployment_list(query) {
    return request({
        url: '/kube/deployment/query',
        method: 'get',
        params: query
    })
}

export function get_service_list(query) {
    return request({
        url: '/kube/service/query',
        method: 'get',
        params: query
    })
}

export function get_ingress_list(query) {
    return request({
        url: '/kube/ingress/query',
        method: 'get',
        params: query
    })
}

export function get_pvc_list(query) {
    return request({
        url: '/kube/pvc/query',
        method: 'get',
        params: query
    })
}

export function get_pods_list(query) {
    return request({
        url: '/kube/pod/query',
        method: 'get',
        params: query
    })
}

export function get_namespaces_list(query) {
    return request({
        url: '/kube/namespace/query',
        method: 'get',
        params: query
    })
}

export function reload_deployment(data) {
    return request({
        url: '/kube/rollout/restart',
        method: 'post',
        data
    })
}



export function restart_pod_list(data) {
    return request({
        url: '/kube/pod/restart',
        method: 'post',
        data
    })
}
