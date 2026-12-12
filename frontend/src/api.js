const KEY = 'lnu_token'
const ROLE_KEY = 'lnu_role'

export const getToken = () => localStorage.getItem(KEY)
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY))
export const getRole = () => localStorage.getItem(ROLE_KEY) || 'student'
export const setRole = (r) => (r ? localStorage.setItem(ROLE_KEY, r) : localStorage.removeItem(ROLE_KEY))
export const clearAuth = () => {
  localStorage.removeItem(KEY)
  localStorage.removeItem(ROLE_KEY)
}

const SERVER_DOWN =
  "Can't reach the Python server. Open a second terminal, go to the backend folder, run python app.py, then try again."

/** Calls the Flask API. Pass `form` (a FormData) to upload a file instead of sending JSON. */
export async function api(path, { method = 'GET', body, form } = {}) {
  const token = getToken()
  let res
  try {
    res = await fetch('/api' + path, {
      method,
      headers: {
        ...(form ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: form || (body ? JSON.stringify(body) : undefined),
    })
  } catch {
    throw new Error(SERVER_DOWN)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || (res.status >= 500 ? SERVER_DOWN : 'Something went wrong. Please try again.'))
    err.status = res.status
    throw err
  }
  return data
}
