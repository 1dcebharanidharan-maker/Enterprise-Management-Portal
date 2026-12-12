import axiosInstance from './axiosInstance';

// ── Attendance ──────────────────────────────────────────────────────────────
export async function checkIn(notes) {
  const res = await axiosInstance.post('/attendance/check-in', { notes });
  return res.data;
}

export async function checkOut() {
  const res = await axiosInstance.post('/attendance/check-out');
  return res.data;
}

export async function getToday() {
  const res = await axiosInstance.get('/attendance/today');
  return res.data;
}

export async function getMyAttendance(params = {}) {
  const res = await axiosInstance.get('/attendance/me', { params });
  return res.data;
}

export async function getAllAttendance(params = {}) {
  const res = await axiosInstance.get('/attendance/all', { params });
  return res.data;
}

export async function getSummary(from, to) {
  const res = await axiosInstance.get('/attendance/summary', { params: { from, to } });
  return res.data;
}

export async function markAttendance(data) {
  const res = await axiosInstance.post('/attendance/mark', data);
  return res.data;
}

// ── Leave ───────────────────────────────────────────────────────────────────
export async function requestLeave(data) {
  const res = await axiosInstance.post('/attendance/leave', data);
  return res.data;
}

export async function getMyLeaves(params = {}) {
  const res = await axiosInstance.get('/attendance/leave/me', { params });
  return res.data;
}

export async function getAllLeaves(params = {}) {
  const res = await axiosInstance.get('/attendance/leave/all', { params });
  return res.data;
}

export async function getPendingLeaves() {
  const res = await axiosInstance.get('/attendance/leave/pending');
  return res.data;
}

export async function reviewLeave(id, decision, reviewNote) {
  const res = await axiosInstance.patch(`/attendance/leave/${id}/review`, { decision, reviewNote });
  return res.data;
}

export async function cancelLeave(id) {
  const res = await axiosInstance.patch(`/attendance/leave/${id}/cancel`);
  return res.data;
}
