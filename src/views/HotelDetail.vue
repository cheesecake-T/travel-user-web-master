<template>
  <div class="hotel-detail-layout">
    <!-- 左侧导航栏 -->
    <Sidebar />

    <!-- 主内容区域 -->
    <div class="main-content">
      <div class="container">
        <!-- 返回按钮 -->
        <button class="back-btn" @click="goBack">
          <span class="arrow">‹</span> 返回酒店列表页
        </button>

        <!-- 头部卡片：图片 + 基础信息 -->
        <div class="header-card">
          <div class="hotel-image-container">
            <img 
              :src="hotelInfo.img ? getImageUrl(hotelInfo.img, 'hotel') : 'https://via.placeholder.com/1000x350?text=暂无酒店图片'" 
              alt="酒店图片" 
              class="hotel-image"
            />
          </div>
          <div class="info-header">
            <div class="hotel-name-row">
              <h2 class="hotel-name">{{ hotelInfo.hotelName || '暂无名称' }}</h2>
            </div>
            <div class="info-tags">
              <span class="tag location">{{ hotelInfo.address || '未知区域' }}</span>
              <span class="tag price">{{ hotelInfo.price || 0 }}/晚起</span>
              <span class="tag rating">⭐ {{ hotelInfo.score || '4.6' }} 分</span>
            </div>
          </div>

          <hr class="divider">

          <div class="section-block">
            <h3 class="section-title">酒店介绍</h3>
            <p class="section-content">{{ hotelInfo.introduce || '暂无详细介绍' }}</p>
          </div>

          <div class="section-block">
            <h3 class="section-title">设施服务</h3>
            <!-- 【修复】补充标签文字 + 修正空判断 -->
            <div class="service-tags">
              <span class="service-tag" v-if="hotelInfo.hasWifi">📶 免费WiFi</span>
              <span class="service-tag" v-if="hotelInfo.hasBreakfast">🍱 含早餐</span>
              <span class="service-tag" v-if="hotelInfo.hasPark">🅿️ 免费停车</span>
              <span class="service-tag" v-if="!hotelInfo.hasWifi && !hotelInfo.hasBreakfast && !hotelInfo.hasPark">暂无额外设施</span>
            </div>
          </div>
        </div>

        <!-- 房型选择 -->
        <div class="room-section">
          <h3 class="section-title"></h3>
          <div class="room-list">
            <div 
              class="room-item" 
              :class="{ active: selectedRoom === room.id }"
              v-for="room in roomList" 
              :key="room.id"
              @click="selectedRoom = room.id"
            >
              <div class="room-info">
                <h4>{{ room.name }}</h4>
                <p>{{ room.desc }}</p>
              </div>
              <div class="room-price">¥{{ room.price }}<span>/晚</span></div>
            </div>
          </div>
        </div>

        <!-- 预订表单 -->
        <div class="booking-section">
          <h3 class="section-title"></h3>
          <div class="booking-form">
            <div class="form-item">
              <label>入住日期</label>
              <input 
                type="date" 
                v-model="booking.checkIn" 
              />
            </div>
            <div class="form-item">
              <label>离店日期</label>
              <input 
                type="date" 
                v-model="booking.checkOut" 
              />
            </div>
            <div class="form-item">
              <label>入住人数</label>
              <input 
                type="number" 
                v-model="booking.peopleNum" 
                min="1" 
                max="10" 
              />
            </div>
            <button class="booking-btn" @click="submitBooking">提交预订</button>
          </div>
        </div>

        <!-- 功能按钮组 -->
        <div class="btn-group">
          <button class="collect-btn" @click="toggleCollect">
            <span v-if="isCollected">❤️</span>
            <span v-else></span>
            收藏酒店
          </button>
          <!-- 【修复】补充按钮文字 -->
          <button class="comment-btn" @click="showCommentModal = true">发表评论</button>
        </div>

        <!-- 用户评价区 -->
        <div class="comment-section">
          <h3 class="section-title">用户评价 ({{ commentList.length }})</h3>
          <div class="comment-list">
            <div class="comment-item" v-for="item in commentList" :key="item.id">
              <div class="comment-avatar"></div>
              <div class="comment-content-wrap">
                <div class="comment-user">{{ item.userName || '匿名用户' }}</div>
                <div class="comment-text">{{ item.content }}</div>
                <div class="comment-time">{{ formatTime(item.createTime) }}</div>
              </div>
            </div>
            <div class="empty-comment" v-if="commentList.length === 0">暂无用户评论</div>
          </div>
        </div>
      </div>

      <!-- 评论弹窗 -->
      <div class="comment-modal" v-if="showCommentModal">
        <div class="modal-content">
          <div class="modal-head">
            <h3>发表评论</h3>
            <span class="close-icon" @click="showCommentModal = false">×</span>
          </div>
          <textarea 
            v-model="commentContent" 
            placeholder="分享你的入住体验..." 
            rows="5"
          ></textarea>
          <div class="modal-buttons">
            <button class="cancel-btn" @click="showCommentModal = false">取消</button>
            <button class="submit-btn" @click="submitComment">发布评论</button>
          </div>
        </div>
      </div>

      <!-- 消息提示弹窗 -->
      <div class="toast-modal" v-if="toast.show" @click="toast.show = false">
        <div class="toast-content" @click.stop>
          <div class="toast-icon"></div>
          <p class="toast-text">{{ toast.message }}</p>
          <button class="toast-btn" @click="toast.show = false">确定</button>
        </div>
      </div>

      <!-- 页脚 -->
      <footer class="footer">
        © 2026 江城 AI Travel | 保留所有权利
      </footer>
    </div>

    <!-- 浮动收藏卡片 -->
    <AiRoutePanel />
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Sidebar from '../components/Sidebar.vue'
import AiRoutePanel from '../components/AiRoutePanel.vue'
import { addFavorite, cancelFavorite, checkFavorite } from '../api/favorite'
import { apiClient } from '../api/config'
import { getImageUrl } from '../utils/imageUtils'
import axios from 'axios'

const route = useRoute()
const router = useRouter()

const hotelId = computed(() => {
  const rawId = route.params.id
  const numId = Number(rawId)
  if (isNaN(numId) || numId <= 0) {
    console.error('无效的 hotelId：', rawId)
    return null
  }
  return numId
})

// 页面数据
const hotelInfo = ref({})
const isCollected = ref(false)
const showCommentModal = ref(false)
const commentContent = ref('')
const commentList = ref([])

// 预订表单
const booking = ref({
  checkIn: '',
  checkOut: '',
  peopleNum: 1
})

// 房型列表
const roomList = computed(() => {
  if (!hotelInfo.value.price) return []
  const basePrice = hotelInfo.value.price
  return [
    {
      id: 1,
      name: '标准大床房',
      desc: '1.8米大床 | 25㎡ | 可住2人',
      price: basePrice
    },
    {
      id: 2,
      name: '标准双床房',
      desc: '两张单人床 | 30㎡ | 可住2人',
      price: Math.round(basePrice * 1.2)
    },
    {
      id: 3,
      name: '豪华大床房',
      desc: '2.0米大床 | 45㎡ | 景观落地窗',
      price: Math.round(basePrice * 1.6)
    }
  ]
})
const selectedRoom = ref(1)

// 自定义消息弹窗状态
const toast = ref({
  show: false,
  message: ''
})
const showToast = (msg) => {
  toast.value.message = msg
  toast.value.show = true
  setTimeout(() => {
    toast.value.show = false
  }, 3000)
}

// 格式化评论时间
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 获取当前用户ID
const getCurrentUserId = () => {
  return localStorage.getItem('userId') || '111111'
}

// 获取酒店详情
const getHotelDetail = async () => {
  if (!hotelId.value) return
  try {
    const res = await apiClient.get(`/hotel/get?id=${hotelId.value}`)
    const data = res.data
    hotelInfo.value = {
      ...data,
      hasWifi: data.service?.includes('WiFi') || false,
      hasBreakfast: data.service?.includes('早餐') || false,
      hasPark: data.service?.includes('停车') || false
    }
    
    // 添加浏览记录
    addBrowseRecord(data)
  } catch (err) {
    console.error('获取酒店详情失败', err)
  }
}

// 添加浏览记录
const addBrowseRecord = (hotelData) => {
  const record = {
    id: hotelData.id,
    name: hotelData.hotelName,
    desc: hotelData.address || '酒店详情',
    img: hotelData.img || 'https://picsum.photos/seed/hotel/100/100',
    visitTime: Date.now(),
    type: 'hotel'
  }
  
  // 获取现有浏览记录
  let history = JSON.parse(localStorage.getItem('browseHistory') || '[]')
  
  // 移除重复记录
  history = history.filter(item => !(item.id === record.id && item.type === 'hotel'))
  
  // 添加到最前面
  history.unshift(record)
  
  // 最多保留20条记录
  if (history.length > 20) {
    history = history.slice(0, 20)
  }
  
  // 保存到localStorage
  localStorage.setItem('browseHistory', JSON.stringify(history))
}

// 检查收藏状态 【修改：传入userId】
const checkCollectStatus = async () => {
  if (!hotelId.value) return
  try {
    const userId = getCurrentUserId()
    isCollected.value = await checkFavorite(hotelId.value, 'hotel', userId)
  } catch (err) {
    console.error('检查收藏状态失败', err)
  }
}

// 收藏/取消收藏 【修改：传入userId】
const toggleCollect = async () => {
  if (!hotelId.value) {
    showToast('酒店ID异常，无法操作收藏')
    return
  }
  try {
    const userId = getCurrentUserId()
    if (isCollected.value) {
      await cancelFavorite(hotelId.value, 'hotel', userId)
    } else {
      await addFavorite(hotelId.value, 'hotel', userId)
    }
    isCollected.value = !isCollected.value
    showToast(isCollected.value ? '收藏成功！' : '已取消收藏')
  } catch (err) {
    console.error('收藏操作失败', err)
    showToast('收藏操作失败，请重试')
  }
}

// 获取评论列表
const getCommentList = async () => {
  if (!hotelId.value) return
  try {
    const res = await apiClient.get(`/hotelComment/list?hotelId=${hotelId.value}`)
    const data = res.data
    commentList.value = data
  } catch (err) {
    console.error('获取评论失败', err)
  }
}

// 提交预订
const submitBooking = () => {
  if (!booking.value.checkIn || !booking.value.checkOut) {
    showToast('请选择入住和离店日期')
    return
  }
  if (new Date(booking.value.checkIn) >= new Date(booking.value.checkOut)) {
    showToast('离店日期必须晚于入住日期')
    return
  }
  showToast('预订成功！')
}

// 检查是否登录
const isLoggedIn = () => {
  return localStorage.getItem('isLoggedIn') === 'true'
}

// 获取当前用户名
const getCurrentUser = () => {
  return localStorage.getItem('username') || '匿名用户'
}

// 提交评论 【核心修改：新增 userId 关联用户】
const submitComment = async () => {
  if (!isLoggedIn()) {
    if (confirm('发表评论需要登录，是否前往登录？')) {
      showCommentModal.value = false
      router.push('/login')
    }
    return
  }

  const content = commentContent.value.trim()
  if (!content) {
    showToast('评论内容不能为空')
    return
  }
  if (!hotelId.value) {
    showToast('酒店ID异常，无法提交评论')
    return
  }

  try {
    const userId = getCurrentUserId()
    const res = await apiClient.post('/hotelComment/add', {
      hotelId: hotelId.value,
      userId: userId,
      userName: getCurrentUser(),
      content: content
    })

    if (res.ok) {
      showToast('评论发布成功！')
      showCommentModal.value = false
      commentContent.value = ''
      await getCommentList()
    } else {
      const errorData = await res.text()
      console.error('后端返回错误:', errorData)
      throw new Error(`提交失败，状态码：${res.status}`)
    }
  } catch (err) {
    console.error('发表评论失败', err)
    showToast(`评论发布失败，请重试：${err.message}`)
  }
}

// 返回列表页
const goBack = () => {
  router.push({
    path: '/hotelList',
    query: {
      area: route.query.area,
      checkIn: route.query.checkIn,
      checkOut: route.query.checkOut,
      type: route.query.type
    }
  })
}

onMounted(() => {
  getHotelDetail()
  checkCollectStatus()
  getCommentList()
  
  // 从URL参数获取日期
  booking.value.checkIn = route.query.checkIn || ''
  booking.value.checkOut = route.query.checkOut || ''
})
</script>

<style scoped>
/* 布局 */
.hotel-detail-layout {
  display: flex;
  min-height: 100vh;
  background: #fff;
}

.main-content {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
}

/* 返回按钮 */
.back-btn {
  background: transparent;
  border: none;
  color: #666;
  font-size: 1rem;
  cursor: pointer;
  padding: 10px 0;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 5px;
  transition: all 0.3s ease;
}

.back-btn:hover {
  color: #d63384;
  transform: translateX(-3px);
}

.arrow {
  font-size: 20px;
  line-height: 1;
}

/* 主体容器 */
.container {
  margin: 32px;
}

/* 头部卡片 */
.header-card {
  background: #fff;
  border-radius: 20px;
  padding: 0 0 24px;
  box-shadow: 0 6px 18px rgba(244, 143, 177, 0.1);
  margin-bottom: 24px;
  overflow: hidden;
}
.hotel-image-container {
  position: relative;
  margin-bottom: 20px;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hotel-image {
  width: 100%;
  height: 400px;
  object-fit: cover;
}
.info-header {
  padding: 0 24px;
}
.hotel-name-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 16px;
}
.hotel-name {
  font-size: 28px;
  color: #333;
  margin: 0;
  font-weight: 700;
}
/* Pick按钮 */
.pick-btn-inline {
  padding: 6px 16px;
  background: #fff;
  border: 2px solid #ff6fa1;
  border-radius: 20px;
  color: #ff6fa1;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 6px;
}
.pick-btn-inline:hover {
  background: #ffe6f0;
}
.pick-btn-inline.picked {
  background: #ffe6f0;
  border-color: #ff6fa1;
}
.info-tags {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}
.tag {
  padding: 8px 16px;
  background: #fff0f5;
  color: #ff6fa1;
  border-radius: 24px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 4px;
}
.divider {
  border: none;
  border-top: 1px solid #ffe4ec;
  margin: 20px 24px;
}
.section-block {
  margin-bottom: 20px;
  padding: 0 24px;
}
.section-title {
  font-size: 18px;
  color: #f48fb1;
  margin: 0 0 12px;
  font-weight: 600;
  text-align: center;
}
.section-content {
  font-size: 15px;
  color: #666;
  line-height: 1.8;
  margin: 0;
  text-align: center;
}
.service-tags {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}
.service-tag {
  padding: 6px 14px;
  background: #fff0f5;
  color: #ff6fa1;
  font-size: 14px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 4px;
}

/* 房型选择 */
.room-section {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 6px 18px rgba(244, 143, 177, 0.1);
}
.room-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.room-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 20px;
  border: 1px solid #ffe4ec;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
}
.room-item:hover, .room-item.active {
  border-color: #ff6fa1;
  background: #fff0f5;
  box-shadow: 0 2px 8px rgba(255, 111, 161, 0.1);
}
.room-info h4 {
  margin: 0 0 6px;
  font-size: 17px;
  color: #333;
  font-weight: 600;
}
.room-info p {
  margin: 0;
  font-size: 14px;
  color: #666;
}
.room-price {
  font-size: 20px;
  color: #ff6fa1;
  font-weight: 700;
}
.room-price span {
  font-size: 14px;
  font-weight: 400;
  color: #999;
}

/* 预订表单 */
.booking-section {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 6px 18px rgba(244, 143, 177, 0.1);
}
.booking-form {
  display: flex;
  gap: 20px;
  align-items: flex-end;
  justify-content: center;
  flex-wrap: wrap;
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.form-item label {
  color: #666;
  font-size: 14px;
  font-weight: 500;
}
.form-item input {
  padding: 12px 16px;
  border: 1px solid #ffe4ec;
  border-radius: 10px;
  width: 170px;
  font-size: 14px;
  transition: all 0.3s ease;
}
.form-item input:focus {
  border-color: #ff6fa1;
  box-shadow: 0 0 0 3px rgba(255, 111, 161, 0.1);
}
.booking-btn {
  padding: 12px 30px;
  background: linear-gradient(135deg,#ffb3cf,#ff6fa1);
  color: #fff;
  border: none;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 10px rgba(255, 111, 161, 0.2);
}
.booking-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* 按钮组 */
.btn-group {
  display: flex;
  gap: 20px;
  margin: 30px 0;
  justify-content: center;
  flex-wrap: wrap;
}
.collect-btn, .comment-btn {
  padding: 14px 30px;
  background: #fff;
  color: #ff6fa1;
  border: 1px solid #ff6fa1;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
}
.collect-btn:hover, .comment-btn:hover {
  background: #ffe6f0;
  transform: translateY(-2px);
  box-shadow: 0 4px 10px rgba(255, 111, 161, 0.1);
}

/* 评论区 */
.comment-section {
  background: #fff;
  padding: 24px;
  border-radius: 20px;
  border: 1px solid #ffe4ec;
  box-shadow: 0 6px 18px rgba(244, 143, 177, 0.1);
}
.comment-section .section-title {
  margin-bottom: 20px;
}
.comment-list {
  margin-top: 12px;
}
.comment-item {
  display: flex;
  gap: 14px;
  padding: 16px 0;
  border-bottom: 1px dashed #ffe4ec;
}
.comment-avatar {
  width: 44px;
  height: 44px;
  background: #ffe6f0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ff6fa1;
  font-size: 20px;
}
.comment-content-wrap {
  flex: 1;
}
.comment-user {
  font-size: 15px;
  color: #333;
  font-weight: 600;
}
.comment-text {
  font-size: 15px;
  color: #666;
  line-height: 1.6;
  margin: 8px 0;
}
.comment-time {
  font-size: 13px;
  color: #999;
}
.empty-comment {
  text-align: center;
  padding: 40px 0;
  color: #999;
  font-size: 15px;
}

/* 评论弹窗 */
.comment-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}
.modal-content {
  background: #fff;
  width: 90%;
  max-width: 520px;
  border-radius: 20px;
  padding: 28px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.2);
}
.modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.modal-head h3 {
  color: #f48fb1;
  margin: 0;
  font-size: 22px;
  font-weight: 600;
}
.close-icon {
  font-size: 24px;
  color: #999;
  cursor: pointer;
  transition: color 0.2s;
}
.close-icon:hover {
  color: #ff6fa1;
}
.modal-content textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 16px;
  border: 1px solid #ffe4ec;
  border-radius: 14px;
  font-size: 15px;
  resize: none;
  outline: none;
  transition: border 0.3s;
}
.modal-content textarea:focus {
  border-color: #ff6fa1;
  box-shadow: 0 0 0 3px rgba(255, 111, 161, 0.1);
}
.modal-buttons {
  display: flex;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 24px;
}
.cancel-btn {
  padding: 12px 26px;
  background: #f8f8f8;
  border: 1px solid #ddd;
  border-radius: 10px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  transition: all 0.3s;
}
.cancel-btn:hover {
  background: #eee;
}
.submit-btn {
  padding: 12px 26px;
  background: linear-gradient(135deg,#ffb3cf,#ff6fa1);
  color: #fff;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  transition: all 0.3s;
  box-shadow: 0 4px 10px rgba(255, 111, 161, 0.2);
}
.submit-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* 消息提示弹窗 */
.toast-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.toast-content {
  background: #fff;
  width: 340px;
  padding: 32px 24px;
  border-radius: 20px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0,0,0,0.2);
}
.toast-icon {
  font-size: 40px;
  margin-bottom: 14px;
}
.toast-text {
  font-size: 17px;
  color: #333;
  margin: 0 0 28px;
  font-weight: 500;
}
.toast-btn {
  padding: 12px 36px;
  background: linear-gradient(135deg,#ffb3cf,#ff6fa1);
  color: #fff;
  border: none;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 10px rgba(255, 111, 161, 0.2);
}
.toast-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* 页脚 */
.footer {
  background: #fff0f5;
  color: #999;
  text-align: center;
  padding: 24px;
  margin-top: 60px;
  border-top: 1px solid #ffe4ec;
  font-size: 14px;
}
</style>