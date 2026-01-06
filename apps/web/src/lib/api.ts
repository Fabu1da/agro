import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

// Auth
export const auth = {
  login: (data: { email?: string; phone?: string; password: string }) =>
    api.post('/auth/login', data),
  register: (data: {
    email?: string;
    phone?: string;
    password: string;
    role?: string;
  }) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

// Farm Profile
export const farmProfile = {
  get: () => api.get('/farm-profile'),
  create: (data: any) => api.post('/farm-profile', data),
  update: (data: any) => api.put('/farm-profile', data),
};

// Plots
export const plots = {
  list: () => api.get('/plots'),
  create: (data: any) => api.post('/plots', data),
  delete: (id: string) => api.delete(`/plots/${id}`),
};

// Seasons
export const seasons = {
  list: () => api.get('/seasons'),
  current: () => api.get('/seasons/current'),
};

// Recommendations
export const recommendations = {
  generate: (data?: { planStartDate?: string }) =>
    api.post('/recommendations/generate', data || {}),
  latest: () => api.get('/recommendations/latest'),
  list: () => api.get('/recommendations'),
  delete: (id: string) => api.delete(`/recommendations/${id}`),
  // Crop confirmation
  getConfirmations: (id: string) =>
    api.get(`/recommendations/${id}/confirmations`),
  confirmCrops: (
    id: string,
    crops: Array<{ cropId: string; allocatedHa: number; notes?: string }>
  ) => api.post(`/recommendations/${id}/confirm-crops`, { crops }),
  getFarmLimits: () => api.get('/recommendations/farm-limits'),
  getCropCompatibility: () => api.get('/recommendations/crop-compatibility'),
};

// Task Plans
export const taskPlans = {
  list: (recommendationId?: string) =>
    api.get('/task-plans', {
      params: recommendationId ? { recommendationId } : {},
    }),
  upcoming: () => api.get('/task-plans/upcoming'),
};

// Notifications
export const notifications = {
  upcoming: () => api.get('/notifications/upcoming'),
  list: (status?: string) =>
    api.get('/notifications', { params: status ? { status } : {} }),
  markSent: (id: string) => api.post(`/notifications/${id}/mark-sent`),
  markFailed: (id: string) => api.post(`/notifications/${id}/mark-failed`),
};

// Admin APIs
export const admin = {
  stats: () => api.get('/admin/stats'),

  // Seasons
  seasons: {
    list: () => api.get('/admin/seasons'),
    create: (data: any) => api.post('/admin/seasons', data),
    update: (id: string, data: any) => api.put(`/admin/seasons/${id}`, data),
    delete: (id: string) => api.delete(`/admin/seasons/${id}`),
  },

  // Crops
  crops: {
    list: () => api.get('/admin/crops'),
    create: (data: any) => api.post('/admin/crops', data),
    update: (id: string, data: any) => api.put(`/admin/crops/${id}`, data),
    delete: (id: string) => api.delete(`/admin/crops/${id}`),
  },

  // Crop Rules
  cropRules: {
    list: () => api.get('/admin/crop-rules'),
    create: (data: any) => api.post('/admin/crop-rules', data),
    update: (id: string, data: any) => api.put(`/admin/crop-rules/${id}`, data),
    delete: (id: string) => api.delete(`/admin/crop-rules/${id}`),
  },

  // Advisories
  advisories: {
    list: () => api.get('/admin/advisories'),
    create: (data: any) => api.post('/admin/advisories', data),
    update: (id: string, data: any) => api.put(`/admin/advisories/${id}`, data),
    delete: (id: string) => api.delete(`/admin/advisories/${id}`),
    publish: (id: string) => api.post(`/admin/advisories/${id}/publish`),
  },
};

// Investor APIs
export const investor = {
  profile: {
    get: () => api.get('/investor/profile'),
    save: (data: any) => api.post('/investor/profile', data),
  },
  dashboard: () => api.get('/investor/dashboard'),
  farmers: () => api.get('/investor/farmers'),
  allocations: {
    list: () => api.get('/investor/allocations'),
    create: (data: any) => api.post('/investor/allocations', data),
    updateStatus: (id: string, status: string) =>
      api.patch(`/investor/allocations/${id}/status`, { status }),
    delete: (id: string) => api.delete(`/investor/allocations/${id}`),
    getExpenses: (id: string) =>
      api.get(`/investor/allocations/${id}/expenses`),
    addExpense: (id: string, data: any) =>
      api.post(`/investor/allocations/${id}/expenses`, data),
  },
  reports: {
    byRegion: () => api.get('/investor/reports/by-region'),
    expenseBreakdown: () => api.get('/investor/reports/expense-breakdown'),
    summary: () => api.get('/investor/reports/summary'),
  },
  // Budget plans (for investors to view and commit)
  budgetPlans: {
    list: (status?: string) =>
      api.get('/investor/budget-plans', { params: status ? { status } : {} }),
    commit: (planId: string, data: { amount: number; message?: string }) =>
      api.post(`/investor/budget-plans/${planId}/commit`, data),
  },
  commitments: {
    list: () => api.get('/investor/commitments'),
    confirm: (id: string) => api.post(`/investor/commitments/${id}/confirm`),
    cancel: (id: string) => api.post(`/investor/commitments/${id}/cancel`),
    disburse: (id: string) => api.post(`/investor/commitments/${id}/disburse`),
  },
};

// Budget Plans (farmer's budget planning)
export const budgetPlans = {
  list: () => api.get('/budget-plans'),
  get: (id: string) => api.get(`/budget-plans/${id}`),
  create: (data: {
    seasonId: string;
    title: string;
    description?: string;
    items: Array<{
      category: string;
      description: string;
      amount: number;
      quantity?: number;
      unitPrice?: number;
      notes?: string;
    }>;
  }) => api.post('/budget-plans', data),
  update: (id: string, data: any) => api.put(`/budget-plans/${id}`, data),
  delete: (id: string) => api.delete(`/budget-plans/${id}`),
  submit: (id: string) => api.post(`/budget-plans/${id}/submit`),
  getCategories: () => api.get('/budget-plans/categories/list'),
  getProgressTracking: () => api.get('/budget-plans/progress/tracking'),
};

// Farmer Investments (received from investors)
export const farmerInvestments = {
  list: () => api.get('/farmer-investments'),
  get: (id: string) => api.get(`/farmer-investments/${id}`),
  getCategories: () => api.get('/farmer-investments/expense-categories'),
  addExpense: (
    investmentId: string,
    data: {
      category: string;
      description: string;
      amount: number;
      receiptUrl?: string;
      expenseDate?: string;
    }
  ) => api.post(`/farmer-investments/${investmentId}/expenses`, data),
  updateExpense: (investmentId: string, expenseId: string, data: any) =>
    api.put(`/farmer-investments/${investmentId}/expenses/${expenseId}`, data),
  deleteExpense: (investmentId: string, expenseId: string) =>
    api.delete(`/farmer-investments/${investmentId}/expenses/${expenseId}`),
};

export default api;
