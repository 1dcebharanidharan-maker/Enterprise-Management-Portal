import axiosInstance, { setAccessToken } from './axiosInstance';

export async function login(email, password) {
  const res = await axiosInstance.post('/auth/login', { email, password });
  const { accessToken, user } = res.data.data;
  setAccessToken(accessToken);
  return { accessToken, user };
}

export async function getPublicDepartments() {
  const res = await axiosInstance.get('/auth/departments');
  return res.data;
}

export async function register(data) {
  const res = await axiosInstance.post('/auth/register', data);
  return res.data;
}

export async function logout() {
  await axiosInstance.post('/auth/logout');
  setAccessToken(null);
}

export async function refreshToken() {
  const res = await axiosInstance.post('/auth/refresh');
  const { accessToken } = res.data.data;
  setAccessToken(accessToken);
  return accessToken;
}

export async function forgotPassword(email) {
  const res = await axiosInstance.post('/auth/forgot-password', { email });
  return res.data;
}

export async function resetPassword(token, password, confirmPassword) {
  const res = await axiosInstance.post('/auth/reset-password', { token, password, confirmPassword });
  return res.data;
}

export async function verifyEmail(token) {
  const res = await axiosInstance.post('/auth/verify-email', { token });
  return res.data;
}

export async function resendVerification(email) {
  const res = await axiosInstance.post('/auth/resend-verification', { email });
  return res.data;
}
