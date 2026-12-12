import axiosInstance from './axiosInstance';

export async function getOrgChart() {
  const res = await axiosInstance.get('/organization/chart');
  return res.data;
}
