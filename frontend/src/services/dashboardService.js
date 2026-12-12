import axiosInstance from './axiosInstance';

export async function getStatistics() {
  const res = await axiosInstance.get('/dashboard/statistics');
  return res.data;
}

export async function getUserGrowth(months = 6) {
  const res = await axiosInstance.get('/dashboard/user-growth', { params: { months } });
  return res.data;
}

export async function getDepartmentStatistics() {
  const res = await axiosInstance.get('/dashboard/department-statistics');
  return res.data;
}

export async function getRecentActivities(limit = 10) {
  const res = await axiosInstance.get('/dashboard/recent-activities', { params: { limit } });
  return res.data;
}
