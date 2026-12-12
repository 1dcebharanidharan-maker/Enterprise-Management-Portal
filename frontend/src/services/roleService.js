import axiosInstance from './axiosInstance';

export async function getRoles() {
  const res = await axiosInstance.get('/roles');
  return res.data;
}

export async function getAllPermissions() {
  const res = await axiosInstance.get('/roles/permissions');
  return res.data;
}

export async function getRoleById(id) {
  const res = await axiosInstance.get(`/roles/${id}`);
  return res.data;
}

export async function createRole(data) {
  const res = await axiosInstance.post('/roles', data);
  return res.data;
}

export async function updateRole(id, data) {
  const res = await axiosInstance.put(`/roles/${id}`, data);
  return res.data;
}

export async function deleteRole(id) {
  const res = await axiosInstance.delete(`/roles/${id}`);
  return res.data;
}
