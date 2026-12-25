const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function getAuthHeaders() {
  try {
    const rawUser = localStorage.getItem('recipemate.user');
    const parsed = rawUser ? JSON.parse(rawUser) : null;
    if (parsed?.accessToken) {
      return { Authorization: `Bearer ${parsed.accessToken}` };
    }
  } catch {
    // ignore
  }
  return {};
}

export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(body.message || 'Login gagal');
  }
  return body;
}

export async function registerUser(name, email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  const body = await response.json();
  if (!response.ok) {
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new Error(msg || 'Registrasi gagal');
  }
  return body;
}

export async function generateRecipeDraftWithAi(prompt) {
  const response = await fetch(`${API_BASE_URL}/ai/generate-recipe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify({ prompt }),
  });
  const body = await response.json();
  if (!response.ok) {
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new Error(msg || `Gagal menghasilkan draf AI (Status: ${response.status})`);
  }
  return body;
}

export async function fetchRecipes(search = '', category = '') {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (category) params.set('category', category);

  const query = params.toString() ? `?${params.toString()}` : '';
  const response = await fetch(`${API_BASE_URL}/recipes${query}`);
  if (!response.ok) {
    throw new Error(`Gagal memuat resep dari server (Status: ${response.status})`);
  }
  return response.json();
}

export async function fetchRecipeById(idOrSlug) {
  const response = await fetch(`${API_BASE_URL}/recipes/${idOrSlug}`);
  if (!response.ok) {
    throw new Error(`Resep dengan ID/slug ${idOrSlug} tidak ditemukan`);
  }
  return response.json();
}

export async function createRecipe(data) {
  const response = await fetch(`${API_BASE_URL}/recipes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(data),
  });

  const body = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(body.message)
      ? body.message.join(', ')
      : body.message || 'Gagal menambahkan resep';
    throw new Error(errorMsg);
  }
  return body;
}

export async function updateRecipe(idOrSlug, data) {
  const response = await fetch(`${API_BASE_URL}/recipes/${idOrSlug}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(data),
  });

  const body = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(body.message)
      ? body.message.join(', ')
      : body.message || 'Gagal memperbarui resep';
    throw new Error(errorMsg);
  }
  return body;
}

export async function deleteRecipe(idOrSlug) {
  const response = await fetch(`${API_BASE_URL}/recipes/${idOrSlug}`, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
      ...getAuthHeaders(),
    },
  });

  const body = await response.json();
  if (!response.ok) {
    const errorMsg = Array.isArray(body.message)
      ? body.message.join(', ')
      : body.message || 'Gagal menghapus resep';
    throw new Error(errorMsg);
  }
  return body;
}
