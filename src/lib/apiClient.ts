// Typed fetch wrapper around the same-origin /api. Surfaces errors clearly so
// poor connectivity never silently loses data (FR-004).

import type {
  StarterDTO,
  StarterWithStatusDTO,
  StarterCreate,
  StarterUpdate,
  FeedingDTO,
  FeedingCreate,
  RecipeDTO,
  RecipeCreate,
  BakeDTO,
  BakeCreate,
  ScheduleDTO,
  ScheduleCreate,
} from '../core/types';
import { identityHeaders } from './identity';

export interface MeDTO {
  current: string;
  people: string[];
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...identityHeaders(),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach the server. Check your connection.');
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  const body = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const errObj = body?.error as { code?: string; message?: string } | undefined;
    throw new ApiError(res.status, errObj?.code ?? 'error', errObj?.message ?? res.statusText);
  }

  return body as T;
}

export const api = {
  // Identity
  me: () => request<MeDTO>('/me'),

  // Starters
  listStarters: () => request<StarterWithStatusDTO[]>('/starters'),
  getStarter: (id: string) => request<StarterWithStatusDTO>(`/starters/${id}`),
  createStarter: (data: StarterCreate) =>
    request<StarterDTO>('/starters', { method: 'POST', body: JSON.stringify(data) }),
  updateStarter: (id: string, data: StarterUpdate) =>
    request<StarterDTO>(`/starters/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteStarter: (id: string) => request<void>(`/starters/${id}`, { method: 'DELETE' }),

  // Feedings
  listFeedings: (starterId: string) => request<FeedingDTO[]>(`/starters/${starterId}/feedings`),
  createFeeding: (starterId: string, data: FeedingCreate) =>
    request<FeedingDTO>(`/starters/${starterId}/feedings`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  deleteFeeding: (id: string) => request<void>(`/feedings/${id}`, { method: 'DELETE' }),

  // Recipes
  listRecipes: () => request<RecipeDTO[]>('/recipes'),
  getRecipe: (id: string) => request<RecipeDTO>(`/recipes/${id}`),
  createRecipe: (data: RecipeCreate) =>
    request<RecipeDTO>('/recipes', { method: 'POST', body: JSON.stringify(data) }),
  updateRecipe: (id: string, data: RecipeCreate) =>
    request<RecipeDTO>(`/recipes/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteRecipe: (id: string) => request<void>(`/recipes/${id}`, { method: 'DELETE' }),

  // Bakes
  listBakes: () => request<BakeDTO[]>('/bakes'),
  createBake: (data: BakeCreate) =>
    request<BakeDTO>('/bakes', { method: 'POST', body: JSON.stringify(data) }),
  updateBake: (id: string, data: BakeCreate) =>
    request<BakeDTO>(`/bakes/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteBake: (id: string) => request<void>(`/bakes/${id}`, { method: 'DELETE' }),

  // Schedules
  listSchedules: () => request<ScheduleDTO[]>('/schedules'),
  createSchedule: (data: ScheduleCreate) =>
    request<ScheduleDTO>('/schedules', { method: 'POST', body: JSON.stringify(data) }),
  deleteSchedule: (id: string) => request<void>(`/schedules/${id}`, { method: 'DELETE' }),
};
