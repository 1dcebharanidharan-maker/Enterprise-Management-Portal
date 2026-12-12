import axiosInstance from './axiosInstance';

export async function getUsers(params = {}) {
  const res = await axiosInstance.get('/users', { params });
  return res.data;
}

export async function getUserById(id) {
  const res = await axiosInstance.get(`/users/${id}`);
  return res.data;
}

export async function createUser(formData) {
  const res = await axiosInstance.post('/users', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function updateUser(id, formData) {
  const isFormData = formData instanceof FormData;
  const res = await axiosInstance.put(`/users/${id}`, formData, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {},
  });
  return res.data;
}

export async function deleteUser(id, permanent = false) {
  const res = await axiosInstance.delete(`/users/${id}`, {
    params: permanent ? { permanent: 'true' } : undefined,
  });
  return res.data;
}

export async function updateUserStatus(id, status) {
  const res = await axiosInstance.patch(`/users/${id}/status`, { status });
  return res.data;
}

export async function restoreUser(id) {
  const res = await axiosInstance.patch(`/users/${id}/restore`);
  return res.data;
}

export async function bulkUpdateStatus(ids, status) {
  const res = await axiosInstance.patch('/users/bulk-status', { ids, status });
  return res.data;
}
