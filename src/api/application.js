import request from '@/utils/request'  // 假设你已有 axios 封装

/**
 * 创建应用
 * @param {Object} data { name, namespace, image, replicas, template_id }
 */
export function create_app(data) {
    return request({
        url: '/apps/create',
        method: 'POST',
        data
    })
}

/**
 * 查询应用列表
 * @param {Object} params { page, page_size, name }
 */
export function get_app_list(params) {
    return request({
        url: '/apps/list',
        method: 'GET',
        params
    })
}

/**
 * 更新应用
 * @param {Number|String} id 应用ID
 * @param {Object} data { name, image, replicas, template_id }
 */
export function update_app(id, data) {
    return request({
        url: `/apps/update/${id}`,
        method: 'PUT',
        data
    })
}

/**
 * 删除应用
 * @param {Number|String} id 应用ID
 */
export function delete_app(id) {
    return request({
        url: `/apps/delete/${id}`,
        method: 'DELETE'
    })
}


