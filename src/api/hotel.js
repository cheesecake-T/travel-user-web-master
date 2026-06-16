import request from './config'

// 获取酒店基础信息
export const getHotelById = (id) => request.get(`/hotel/get?id=${id}`)
// 获取酒店评论
export const getHotelCommentList = (hotelId) => request.get(`/hotelComment/list?hotelId=${hotelId}`)

// 酒店收藏专属接口（对接后端 /hotelCollect）
export const checkHotelCollect = (hotelId, userId) => {
  return request.get(`/hotelCollect/check?hotelId=${hotelId}&userId=${userId}`)
}
export const addHotelCollect = (hotelId, userId) => {
  return request.post('/hotelCollect/add', { hotelId, userId })
}
export const cancelHotelCollect = (hotelId, userId) => {
  return request.delete('/hotelCollect/cancel', { data: { hotelId, userId } })
}
// 我的收藏页使用：获取用户所有酒店收藏
export const getUserHotelCollectList = (userId) => {
  return request.get(`/hotelCollect/list?userId=${userId}`)
}