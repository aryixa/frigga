const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const USER_STORAGE_KEY = 'frigga_user';

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.email && parsed.role) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearStoredUser() {
  localStorage.removeItem(USER_STORAGE_KEY);
}

async function parseResponse(response) {
  const body = await response.text();
  if (!body) return null;

  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

function getErrorMessage(data, response) {
  if (data && typeof data === 'object') {
    const errors = Array.isArray(data.errors)
      ? data.errors
          .map((error) =>
            typeof error === 'string' ? error : error?.message
          )
          .filter(Boolean)
      : [];
    const message = [data.message, ...errors].filter(Boolean).join(': ');
    if (message) return message;
  } else if (typeof data === 'string' && data.trim()) {
    return data.trim();
  }

  return `Request failed with status ${response.status}`;
}

async function request(path, options = {}) {
  const storedUser = getStoredUser();
  const roleHeader = storedUser?.role
    ? { 'x-user-role': storedUser.role }
    : {};

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...roleHeader,
      ...(options.headers || {}),
    },
  });

  const data = await parseResponse(response);
  if (!response.ok) {
    const error = new Error(getErrorMessage(data, response));
    error.status = response.status;
    throw error;
  }

  return data;
}

export function login(credentials) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function fetchServices() {
  return request('/api/services');
}

export function createService(payload) {
  return request('/api/services', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateService(id, payload) {
  return request(`/api/services/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteService(id) {
  return request(`/api/services/${id}`, {
    method: 'DELETE',
  });
}

export function fetchIncidents() {
  return request('/api/incidents');
}

export function createIncident(payload) {
  return request('/api/incidents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function addTimelineNote(incidentId, payload) {
  return request(`/api/incidents/${incidentId}/timeline`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteIncident(id) {
  return request(`/api/incidents/${id}`, {
    method: 'DELETE',
  });
}

export function simulateOutage() {
  return request('/api/incidents/simulate', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
