import axiosInstance from './axiosInstance';

export async function getDepartments(params = {}) {
  const res = await axiosInstance.get('/departments', { params });
  return res.data;
}

export async function getDepartmentById(id) {
  const res = await axiosInstance.get(`/departments/${id}`);
  return res.data;
}

export async function createDepartment(data) {
  const res = await axiosInstance.post('/departments', data);
  return res.data;
}

export async function updateDepartment(id, data) {
  const res = await axiosInstance.put(`/departments/${id}`, data);
  return res.data;
}

export async function deleteDepartment(id) {
  const res = await axiosInstance.delete(`/departments/${id}`);
  return res.data;
}
