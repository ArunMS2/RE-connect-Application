import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });

// Lets the ToastProvider (mounted once, near the root) surface network/server
// failures anywhere an API call is made, without every page having to wire
// its own try/catch just to show "couldn't save".
let globalErrorHandler: ((message: string) => void) | null = null;
export function setGlobalErrorHandler(fn: (message: string) => void) {
  globalErrorHandler = fn;
}
api.interceptors.response.use(
  (res) => res,
  (err) => {
    // 401 on login is expected/handled locally by the login form, not a toast-worthy failure.
    const isLoginAttempt = err?.config?.url?.includes('/auth/login');
    if (!isLoginAttempt && globalErrorHandler) {
      const msg = err?.response?.data?.error || (err?.request && !err?.response ? 'No connection — check your network' : 'Something went wrong');
      globalErrorHandler(msg);
    }
    return Promise.reject(err);
  }
);

export interface Outlet {
  outlet_code: string;
  name: string;
  type: string;
  town: string;
  owner_name: string;
  phone: string;
  onboarded_date: string;
  credit_days: number;
  is_cod: number;
  latitude: number;
  longitude: number;
  status: string;
  assigned_bdm_code: string;
  health?: string;
  lastBillingMonth?: string | null;
  trendPct?: number | null;
  lastVisitDate?: string | null;
  priority?: string;
  visitId?: number;
  bdm_name?: string;
}

export interface Bdm {
  bdm_code: string;
  name: string;
  territory: string;
  phone: string;
  joined_date: string;
}

export interface VisitSession {
  id: number;
  outlet_code: string;
  bdm_code: string;
  status: 'in_progress' | 'completed' | 'cancelled';
  visit_date: string;
  purpose: string;
  clock_in_at: string;
  clock_out_at: string | null;
  duration_mins: number | null;
  performance_discussed: string | null;
  performance_notes: string | null;
  previous_order_issue: string | null;
  challenges_json: string[];
  challenges_notes: string | null;
  support_json: string[];
  support_notes: string | null;
  checklist_json: { item: string; checked: boolean; note?: string }[];
  collection_amount: number;
  payment_mode: string | null;
  reference_number: string | null;
  collection_notes: string | null;
  previous_outstanding: number;
  remaining_outstanding: number;
  order_placed: string | null;
  order_product: string | null;
  order_quantity: number | null;
  order_value: number | null;
  order_expected_delivery: string | null;
  order_notes: string | null;
  other_notes: string | null;
  follow_up_required: string | null;
  follow_up_topic: string | null;
  follow_up_date: string | null;
  follow_up_notes: string | null;
  ai_summary: string | null;
  outcome_json: string[];
  outcome_notes: string | null;
  next_followup_date: string | null;
  next_visit_required: string | null;
  next_visit_date: string | null;
  next_visit_purpose: string | null;
  next_visit_notes: string | null;
  order_photo: string | null;
  collection_photo: string | null;
  visit_photo: string | null;
  visit_location_lat: number | null;
  visit_location_lng: number | null;
  completeness?: { key: string; label: string; done: boolean; applicable?: boolean }[];
}

export interface PreviousOrder {
  visit_date: string;
  order_product: string;
  order_quantity: number;
  order_value: number;
  order_expected_delivery: string | null;
}

export interface AppConfig {
  checklists: Record<string, string[]>;
  challengeTags: string[];
  supportTags: string[];
  outcomeTags: { key: string; label: string }[];
  orderIssueOptions: string[];
  followUpTopics: string[];
  productOptions: string[];
  productPrices: Record<string, number>;
}

export interface DaySummary {
  visitCount: number;
  orderCount: number;
  orderValue: number;
  collectionCount: number;
  collectionValue: number;
  openFollowUps: number;
  pendingCount: number;
  summary: string;
  source: string;
  date: string;
}

export interface MyVisitRow {
  id: number;
  outlet_code: string;
  outlet_name: string;
  status: string;
  visit_date: string;
  duration_mins: number | null;
  outcome_json: string[];
  collection_amount: number;
  order_value: number;
}

export interface MyOrderRow {
  id: number;
  outlet_code: string;
  outlet_name: string;
  visit_date: string;
  order_product: string;
  order_quantity: number;
  order_value: number;
  order_expected_delivery: string | null;
}

export interface MyCollectionRow {
  id: number;
  outlet_code: string;
  outlet_name: string;
  visit_date: string;
  collection_amount: number;
  payment_mode: string | null;
  reference_number: string | null;
  remaining_outstanding: number;
}

export const Api = {
  login: (phone: string, password: string) => api.post('/auth/login', { phone, password }).then((r) => r.data),
  bdms: () => api.get<Bdm[]>('/bdms').then((r) => r.data),
  beat: (bdmCode: string) => api.get(`/bdms/${bdmCode}/beat`).then((r) => r.data),
  brief: (bdmCode: string, outletCode: string) => api.get(`/bdms/${bdmCode}/brief/${outletCode}`).then((r) => r.data),
  outlets: (params: Record<string, string> = {}) => api.get<{ count: number; outlets: Outlet[] }>('/outlets', { params }).then((r) => r.data),
  outlet: (code: string) => api.get(`/outlets/${code}`).then((r) => r.data),
  outletVisits: (code: string) => api.get(`/outlets/${code}/visits`).then((r) => r.data),
  outletBilling: (code: string) => api.get(`/outlets/${code}/billing`).then((r) => r.data),
  outletRelationshipSummary: (code: string) => api.get<{ summary: string; source: string }>(`/outlets/${code}/relationship-summary`).then((r) => r.data),
  dashboard: () => api.get('/dashboard').then((r) => r.data),
  reports: () => api.get('/dashboard/reports').then((r) => r.data),
  config: () => api.get<AppConfig>('/config').then((r) => r.data),
  activeVisit: (bdmCode: string) => api.get<VisitSession | null>(`/visits/active/${bdmCode}`).then((r) => r.data),
  clockIn: (bdm_code: string, outlet_code: string, purpose: string, photo?: string | null, lat?: number | null, lng?: number | null) =>
    api.post<VisitSession>('/visits/clock-in', { bdm_code, outlet_code, purpose, visit_photo: photo, visit_location_lat: lat, visit_location_lng: lng }).then((r) => r.data),
  getVisit: (id: number) => api.get<VisitSession>(`/visits/${id}`).then((r) => r.data),
  previousOrders: (id: number) => api.get<PreviousOrder[]>(`/visits/${id}/previous-orders`).then((r) => r.data),
  patchVisit: (id: number, data: Partial<VisitSession>) => api.patch<VisitSession>(`/visits/${id}`, data).then((r) => r.data),
  aiSummary: (id: number) => api.post<{ summary: string; source: string }>(`/visits/${id}/ai-summary`).then((r) => r.data),
  clockOut: (
    id: number,
    payload: {
      outcome_json: string[];
      outcome_notes?: string;
      next_followup_date?: string | null;
      ai_summary?: string;
      next_visit_required?: string;
      next_visit_date?: string | null;
      next_visit_purpose?: string;
      next_visit_notes?: string;
    }
  ) => api.post<VisitSession>(`/visits/${id}/clock-out`, payload).then((r) => r.data),
  cancelVisit: (id: number) => api.post(`/visits/${id}/cancel`).then((r) => r.data),
  createVoiceNote: (visitId: number, field_context: string, raw_transcript: string, language: string) =>
    api.post(`/visits/${visitId}/voice-notes`, { field_context, raw_transcript, language }).then((r) => r.data),
  updateVoiceNote: (visitId: number, noteId: number, data: { cleaned_text?: string; accepted?: boolean; final_value?: string }) =>
    api.patch(`/visits/${visitId}/voice-notes/${noteId}`, data).then((r) => r.data),
  myVisits: (bdmCode: string, status?: string) =>
    api.get<MyVisitRow[]>(`/bdms/${bdmCode}/visits`, { params: status ? { status } : {} }).then((r) => r.data),
  myOrders: (bdmCode: string) => api.get<MyOrderRow[]>(`/bdms/${bdmCode}/orders`).then((r) => r.data),
  myCollections: (bdmCode: string) => api.get<MyCollectionRow[]>(`/bdms/${bdmCode}/collections`).then((r) => r.data),
  daySummary: (bdmCode: string) => api.get<DaySummary>(`/bdms/${bdmCode}/day-summary`).then((r) => r.data),
};
