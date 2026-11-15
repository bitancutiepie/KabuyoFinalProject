import type {
  User,
  Car,
  CarFacets,
  CarFilterParams,
  CarReview,
  Reservation,
  ReservationReceipt,
  SellSubmission,
  Inquiry,
  TestDrive,
  AdminSummary,
  AdminCarParams,
} from '../types';

export class ApiError extends Error {
  status: number;
  code: string;
  fields: Record<string, string> | null;

  constructor(payload: any, status: number) {
    const detail = (payload && payload.error) || {};
    super(detail.message || `Request failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.code = detail.code || 'UNKNOWN';
    this.fields = detail.fields || null;
  }
}

const BASE = '/api';

interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: any;
  signal?: AbortSignal;
}

async function request<T>(path: string, options?: RequestOptions): Promise<T> {
  const opts = options || {};
  const isForm = typeof FormData !== 'undefined' && opts.body instanceof FormData;

  const headers: Record<string, string> = {
    'X-Requested-With': 'fetch',
    Accept: 'application/json',
    ...(opts.headers || {}),
  };

  if (opts.body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(BASE + path, {
    method: opts.method || 'GET',
    credentials: 'include',
    headers,
    signal: opts.signal,
    body: opts.body === undefined ? undefined : isForm ? opts.body : JSON.stringify(opts.body),
  });

  let payload: any = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok || (payload && payload.ok === false)) {
    throw new ApiError(payload, response.status);
  }

  return (payload ? payload.data : null) as T;
}

function qs(params?: Record<string, any>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const api = {
  health: () => request<{ status: string; database: { reachable: boolean } }>('/health'),

  auth: {
    me: () => request<{ user: User | null }>('/auth/me'),
    login: (credentials: { email: string; password: string }) =>
      request<{ user: User }>('/auth/login', { method: 'POST', body: credentials }),
    register: (payload: { full_name: string; email: string; password: string; phone?: string }) =>
      request<{ user: User }>('/auth/register', { method: 'POST', body: payload }),
    logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  },

  cars: {
    list: (params?: CarFilterParams) =>
      request<{ items: Car[]; total: number; page: number; totalPages: number }>('/cars' + qs(params)),
    facets: () => request<CarFacets>('/cars/facets'),
    get: (id: number | string) => request<Car>('/cars/' + encodeURIComponent(id)),
    compare: (ids: (number | string)[]) =>
      request<{ items: Car[]; missing?: number[] }>('/cars/compare?ids=' + encodeURIComponent(ids.join(','))),
    reviews: (id: number | string) =>
      request<{ items: any[]; avgRating?: number; count?: number }>('/cars/' + encodeURIComponent(id) + '/reviews'),
  },

  reservations: {
    create: (payload: {
      carId: number | string;
      buyerName: string;
      buyerEmail: string;
      buyerPhone: string;
      contactMethod: 'phone' | 'whatsapp' | 'email';
      notes?: string;
    }) => request<{ reservation: Reservation; depositAmount: number; holdExpiresAt: string }>('/reservations', {
      method: 'POST',
      body: payload,
    }),
    mine: () => request<{ reservations: Reservation[] }>('/reservations/me'),
    cancel: (id: number | string) =>
      request<{ reservation: Reservation }>('/reservations/' + encodeURIComponent(id) + '/cancel', { method: 'PATCH' }),
    receipt: (ref: string) => request<ReservationReceipt>('/reservations/' + encodeURIComponent(ref) + '/receipt'),
  },

  sell: {
    submit: (formData: FormData) =>
      request<{ submission: SellSubmission; refNo: string }>('/sell-submissions', { method: 'POST', body: formData }),
    mine: () => request<{ submissions: SellSubmission[] }>('/sell-submissions/me'),
  },

  inquiries: {
    create: (payload: {
      carId?: number | string | null;
      name: string;
      email: string;
      phone?: string;
      subject?: string;
      message: string;
      type?: 'general' | 'price_negotiation' | 'test_drive';
    }) => request<{ inquiry: Inquiry; refNo: string }>('/inquiries', { method: 'POST', body: payload }),
  },

  testDrives: {
    create: (payload: {
      carId: number | string;
      name: string;
      email: string;
      phone: string;
      preferredDate: string;
      preferredTime: string;
      notes?: string;
    }) => request<{ testDrive: TestDrive; refNo: string }>('/test-drives', { method: 'POST', body: payload }),
  },

  admin: {
    summary: () => request<AdminSummary>('/admin/analytics/summary'),
    analytics: (chart: string) => request<any>('/admin/analytics/' + encodeURIComponent(chart)),
    cars: (params?: AdminCarParams) =>
      request<{ items: Car[]; total: number; page: number; totalPages: number }>('/admin/cars' + qs(params)),
    createCar: (payload: Partial<Car>) =>
      request<Car>('/admin/cars', { method: 'POST', body: payload }),
    updateCar: (id: number | string, payload: Partial<Car>) =>
      request<Car>('/admin/cars/' + encodeURIComponent(id), { method: 'PATCH', body: payload }),
    setCarStatus: (id: number | string, status: string) =>
      request<Car>('/admin/cars/' + encodeURIComponent(id) + '/status', { method: 'PATCH', body: { status } }),
    hideCar: (id: number | string) =>
      request<{ message: string }>('/admin/cars/' + encodeURIComponent(id), { method: 'DELETE' }),
    reservations: (params?: Record<string, any>) =>
      request<{ items: Reservation[]; total: number }>('/admin/reservations' + qs(params)),
    setReservationStatus: (id: number | string, status: string) =>
      request<Reservation>('/admin/reservations/' + encodeURIComponent(id), { method: 'PATCH', body: { status } }),
    consignments: (params?: Record<string, any>) =>
      request<{ items: SellSubmission[]; total: number }>('/admin/sell-submissions' + qs(params)),
    setConsignmentStatus: (id: number | string, status: string, adminNotes?: string) =>
      request<SellSubmission>('/admin/sell-submissions/' + encodeURIComponent(id), {
        method: 'PATCH',
        body: { status, adminNotes },
      }),
    inquiries: (params?: Record<string, any>) =>
      request<{ items: Inquiry[]; total: number }>('/admin/inquiries' + qs(params)),
    setInquiryStatus: (id: number | string, status: string) =>
      request<Inquiry>('/admin/inquiries/' + encodeURIComponent(id), { method: 'PATCH', body: { status } }),
    testDrives: (params?: Record<string, any>) =>
      request<{ items: TestDrive[]; total: number }>('/admin/test-drives' + qs(params)),
    setTestDriveStatus: (id: number | string, status: string) =>
      request<TestDrive>('/admin/test-drives/' + encodeURIComponent(id), { method: 'PATCH', body: { status } }),
    reviews: (params?: Record<string, any>) =>
      request<{ items: CarReview[]; total: number }>('/admin/reviews' + qs(params)),
    setReviewStatus: (id: number | string, status: string) =>
      request<CarReview>('/admin/reviews/' + encodeURIComponent(id), { method: 'PATCH', body: { status } }),
  },
};

// Formatting helpers
export function formatPeso(value: number | string | undefined | null): string {
  const num = Number(value || 0);
  return '₱' + num.toLocaleString('en-PH', { maximumFractionDigits: 0 });
}

export function formatKm(value: number | undefined | null): string {
  const num = Number(value || 0);
  return num.toLocaleString('en-PH') + ' km';
}

export function formatDate(dateString: string | undefined | null): string {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return String(dateString);
  return d.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

