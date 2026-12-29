export async function api(path, method = 'GET', body) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
    body: body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) { localStorage.clear(); location.assign('/'); }
  if (!res.ok) throw new Error(data.message || 'Cannot reach the server');
  return data;
}
