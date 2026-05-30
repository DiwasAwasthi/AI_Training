import { API_URL } from './lib/config';
import type {
  Token,
  User,
  Inventory,
  Category,
  Item,
  DashboardStats,
  ItemCreate,
  ItemUpdate,
} from './types';
import { getToken, clearToken } from './lib/auth';

const buildUrl = (path: string) => `${API_URL.replace(/\/+$/, '')}${path}`;

async function authFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers ?? {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (
    options.body &&
    !(options.body instanceof URLSearchParams) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(buildUrl(path), {
    ...options,
    headers,
  });

  if (response.status === 401) {
    clearToken();
    window.location.assign('/login');
    throw new Error('Unauthorized');
  }

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    const message = json?.detail || json?.message || response.statusText;
    throw new Error(message ?? 'Request failed');
  }

  return json as T;
}

export async function register(
  email: string,
  password: string,
  name?: string,
): Promise<Token> {
  return authFetch<Token>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
}

export async function login(
  email: string,
  password: string,
): Promise<Token> {
  const body = new URLSearchParams();
  body.set('username', email);
  body.set('password', password);

  return authFetch<Token>('/auth/login', {
    method: 'POST',
    body,
  });
}

export async function getMe(): Promise<User> {
  return authFetch<User>('/auth/me');
}

export async function getDashboardStats(): Promise<DashboardStats> {
  return authFetch<DashboardStats>('/dashboard/stats');
}

export async function getInventories(): Promise<Inventory[]> {
  return authFetch<Inventory[]>('/inventories');
}

export async function createInventory(
  name: string,
  description?: string,
): Promise<Inventory> {
  return authFetch<Inventory>('/inventories', {
    method: 'POST',
    body: JSON.stringify({ name, description }),
  });
}

export async function updateInventory(
  id: string,
  name: string,
  description?: string,
): Promise<Inventory> {
  return authFetch<Inventory>(`/inventories/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name, description }),
  });
}

export async function deleteInventory(id: string): Promise<void> {
  return authFetch<void>(`/inventories/${id}`, {
    method: 'DELETE',
  });
}

export async function getInventory(id: string): Promise<Inventory> {
  return authFetch<Inventory>(`/inventories/${id}`);
}

export async function getCategories(invId: string): Promise<Category[]> {
  return authFetch<Category[]>(`/inventories/${invId}/categories`);
}

export async function createCategory(
  invId: string,
  name: string,
  description?: string,
): Promise<Category> {
  return authFetch<Category>(`/inventories/${invId}/categories`, {
    method: 'POST',
    body: JSON.stringify({ name, description }),
  });
}

export async function updateCategory(
  invId: string,
  catId: string,
  name: string,
  description?: string,
): Promise<Category> {
  return authFetch<Category>(`/inventories/${invId}/categories/${catId}`, {
    method: 'PUT',
    body: JSON.stringify({ name, description }),
  });
}

export async function deleteCategory(
  invId: string,
  catId: string,
): Promise<void> {
  return authFetch<void>(`/inventories/${invId}/categories/${catId}`, {
    method: 'DELETE',
  });
}

export async function getItems(params?: {
  cat_id?: string;
  inv_id?: string;
}): Promise<Item[]> {
  const searchParams = new URLSearchParams();
  if (params?.cat_id) searchParams.set('cat_id', params.cat_id);
  if (params?.inv_id) searchParams.set('inv_id', params.inv_id);
  const suffix = searchParams.toString() ? `?${searchParams.toString()}` : '';
  return authFetch<Item[]>(`/items${suffix}`);
}

export async function createItem(data: ItemCreate): Promise<Item> {
  return authFetch<Item>('/items', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateItem(
  id: string,
  data: ItemUpdate,
): Promise<Item> {
  return authFetch<Item>(`/items/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteItem(id: string): Promise<void> {
  return authFetch<void>(`/items/${id}`, {
    method: 'DELETE',
  });
}
