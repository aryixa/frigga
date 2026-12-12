const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (data && (data.message || (data.errors && data.errors.join(', ')))) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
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
