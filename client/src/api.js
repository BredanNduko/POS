import { demoRequest } from './demo/server';

const ROOT = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
const TOKEN = 'pos.token';

let onSignedOut = () => {};
export const whenSignedOut = (callback) => { onSignedOut = callback; };
export const getToken = () => localStorage.getItem(TOKEN);
export const signOut = () => { localStorage.removeItem(TOKEN); onSignedOut(); };

/** The server answers {detail}, {field: [messages]} or [messages]. People only need the sentence. */
function readableError(body) {
  if (!body) return null;
  if (typeof body === 'string') return body;
  if (Array.isArray(body)) return readableError(body[0]);
  if (body.detail) return body.detail;
  return readableError(Object.values(body)[0]);
}

async function request(method, path, data) {
  if (__DEMO__) return demoRequest(method, path, data);

  let response;
  try {
    response = await fetch(`${ROOT}/${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() && { Authorization: `Token ${getToken()}` }),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check that it's running, then try again.");
  }
  if (response.status === 401) signOut();
  if (response.status === 204) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readableError(body) || 'Something went wrong. Try again.');
  return body;
}

export async function signIn(username, password) {
  const { token } = await request('POST', 'login/', { username, password });
  localStorage.setItem(TOKEN, token);
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, data) => request('POST', path, data),
  put: (path, data) => request('PUT', path, data),
  remove: (path) => request('DELETE', path),
};
