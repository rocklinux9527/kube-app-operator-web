import request from '@/utils/request'  // 假设你

export function get_templates_list(params) {
    return request({
        url: '/templates/list',
        method: 'GET',
        params
    })
}



/**
 * 创建应用
 * @param {Object} data { name, namespace, image, replicas, template_id }
 */
export function create_templates_list(data) {
    return request({
        url: '/templates/create',
        method: 'POST',
        data
    })
}


/**
 * 更新应用
 * @param {Number|String} id 应用ID
 * @param {Object} data { name, image, replicas, template_id }
 */
export function update_templates_list(id, data) {
    return request({
        url: `/templates/update/${id}`,
        method: 'PUT',
        data
    })
}

/**
 * 删除应用
 * @param {Number|String} id 应用ID
 */
export function delete_templates_list(id) {
    return request({
        url: `/templates/delete/${id}`,
        method: 'DELETE'
    })
}

