import axiosInstance from './axiosInstance';

export async function getUserReport(params = {}) {
  const res = await axiosInstance.get('/reports/users', { params });
  return res.data;
}

export async function getDepartmentReport() {
  const res = await axiosInstance.get('/reports/departments');
  return res.data;
}

export async function getActivityReport(params = {}) {
  const res = await axiosInstance.get('/reports/activity', { params });
  return res.data;
}
