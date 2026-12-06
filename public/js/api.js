// Fetch API wrapper + session helpers (ES module)
export const CATEGORIES = ['Electronics', 'Books & Stationery', 'ID & Cards', 'Clothing', 'Keys', 'Bags', 'Accessories', 'Other'];

export const session = {
  token: () => localStorage.getItem('token'),
  user: () => JSON.parse(localStorage.getItem('user') || 'null'),
  set(token, user) { localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user)); },
  clear() { localStorage.removeItem('token'); localStorage.removeItem('user'); }
};

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = session.token();
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch('/api' + path, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) session.clear();
    throw new Error(data.error || 'Request failed');
  }
  return data;
}
