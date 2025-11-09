import request from '@/utils/request'

export function get_approvals_list(query) {
  return request({ url: '/approvals/list', method: 'get', params: query })
}

export function get_approvals_id(query) {
  return request({ url: '/approvals/list', method: 'get', params: query })
}


export function create_approvals_list(data) {
  return request({ url: '/approvals/create', method: 'post', data })
}


// 判断修改和下线
export function submitApprovalRequest(data, operation) {
  return request({
    url: '/approvals/create',
    method: 'post',
    data: { ...data, operation }  // operation = CREATE / UPDATE / DELETE
})
}

export function delete_approvals_service_name(data) {
  return request({ url: '/approvals/delete', method: 'delete', data })
}


export function update_approvals_list(data) {
  return request({ url: '/approvals/create', method: 'post', data })
}


export function getApprovalList(query) {
  return request({ url: '/approvals/list', method: 'get', params: query })
}


export function batchGetApprovals(data) {
  return request({ url: '/approvals/batch', method: 'post', data })
}

export function getApprovalDetail(id) {
  return request({ url: `/approvals/single/${id}`, method: 'get' })
}

export function postApprove(id, data) {
  return request({ url: `/approvals/${id}/approve`, method: 'post', data })
}

export function postReject(id, data) {
  return request({ url: `/approvals/${id}/reject`, method: 'post', data })
}



export function createApproval(data) {
  return request({ url: '/approvals/create', method: 'post', data })
}

export function updateApproval(id, data) {
  return request({ url: `/approvals/update/${id}`, method: 'put', data })
}