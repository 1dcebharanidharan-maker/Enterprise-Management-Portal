import axiosInstance from './axiosInstance';

export async function getNotifications(params = {}) {
  const res = await axiosInstance.get('/notifications', { params });
  return res.data;
}

export async function markRead(id) {
  const res = await axiosInstance.patch(`/notifications/${id}/read`);
  return res.data;
}

export async function markAllRead() {
  const res = await axiosInstance.patch('/notifications/read-all');
  return res.data;
}
