/**
 * Hyrion API client
 * - Attaches Bearer token from memory (not localStorage)
 * - Attaches X-CSRF-Token from cookie
 * - Auto-refreshes on 401
 * - Never stores tokens in localStorage
 */
import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import Cookies from "js-cookie";
import type {
  CreateSnapshotRequest,
  GenerateCoverLetterRequest,
  PaginatedResponse,
  SnapshotDetail,
  SnapshotListItem,
  ResumeVersion,
  CoverLetterVersion,
  InterviewPrepPlan,
  InterviewSession,
  FunnelItem,
  SkillGrowthItem,
  User,
  IntegrityVerifyResult,
  StatusHistoryItem,
  ResumeDiff,
  UserProfile,
  UserProfileBase,
  ATSAnalysisResult,
} from "@/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_PREFIX = "/api/v1";

// ── In-memory token store ─────────────────────────────────────
let _accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  _accessToken = token;
}

export function getAccessToken(): string | null {
  return _accessToken;
}

export function clearTokens() {
  _accessToken = null;
}

// ── Axios instance ────────────────────────────────────────────
const _api: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}${API_PREFIX}`,
  withCredentials: true,
  timeout: 30_000,
});

// ── Interceptors ──────────────────────────────────────────────
_api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`;
  }
  const method = config.method?.toUpperCase();
  if (method && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = Cookies.get("csrf_token");
    if (csrf) {
      config.headers["X-CSRF-Token"] = csrf;
    }
  }
  return config;
});

let _isRefreshing = false;
let _refreshQueue: Array<{
  resolve: (value: string) => void;
  reject: (reason?: unknown) => void;
}> = [];

_api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/refresh") &&
      !originalRequest.url?.includes("/auth/login")
    ) {
      if (_isRefreshing) {
        return new Promise((resolve, reject) => {
          _refreshQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return _api(originalRequest);
        });
      }
      originalRequest._retry = true;
      _isRefreshing = true;
      try {
        const { data } = await axios.post(
          `${BASE_URL}${API_PREFIX}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const newToken: string = data.access_token;
        setAccessToken(newToken);
        _refreshQueue.forEach(({ resolve }) => resolve(newToken));
        _refreshQueue = [];
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return _api(originalRequest);
      } catch (refreshError) {
        _refreshQueue.forEach(({ reject }) => reject(refreshError));
        _refreshQueue = [];
        clearTokens();
        if (typeof window !== "undefined") {
          window.location.href = "/auth/login";
        }
        return Promise.reject(refreshError);
      } finally {
        _isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

// ── API Modules ───────────────────────────────────────────────
export const authApi = {
  login: ({ email, password }: { email: string; password: string }) =>
    _api.post<{ access_token: string }>("/auth/login", { email, password }),
  register: ({ email, password, full_name }: { email: string; password: string; full_name?: string }) =>
    _api.post<User>("/auth/register", { email, password, full_name }),
  logout: () => _api.post("/auth/logout"),
  me: () => _api.get<User>("/auth/me"),
};

export const snapshotApi = {
  create: (req: CreateSnapshotRequest) => _api.post<SnapshotDetail>("/applications", req),
  list: (cursor?: string, status?: string) =>
    _api.get<PaginatedResponse<SnapshotListItem>>("/applications", { params: { cursor, status } }),
  get: (id: string) => _api.get<SnapshotDetail>(`/applications/${id}`),
  updateStatus: (id: string, new_status: string, note?: string) =>
    _api.patch(`/applications/${id}/status`, { new_status, note }),
  verify: (id: string) => _api.get<IntegrityVerifyResult>(`/applications/${id}/verify`),
  history: (id: string) => _api.get<StatusHistoryItem[]>(`/applications/${id}/history`),
  prepPlans: (id: string) => _api.get<InterviewPrepPlan[]>(`/applications/${id}/prep-plans`),
};

export const resumeApi = {
  upload: (file: File, label?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    if (label) fd.append("label", label);
    return _api.post<ResumeVersion>("/resumes", fd);
  },
  list: () => _api.get<ResumeVersion[]>("/resumes"),
  get: (id: string) => _api.get<ResumeVersion>(`/resumes/${id}`),
  getText: (id: string) => _api.get<ResumeVersion & { parsed_text: string }>(`/resumes/${id}/text`),
  downloadUrl: (id: string) => _api.get<{ url: string; expires_in: number }>(`/resumes/${id}/download-url`),
  diff: (versionA: string, versionB: string) =>
    _api.get<ResumeDiff>("/resumes/diff/compare", { params: { version_a: versionA, version_b: versionB } }),
  atsAnalyze: (id: string, jobDescription: string) =>
    _api.post<ATSAnalysisResult>(`/resumes/${id}/ats-analyze`, { job_description: jobDescription }),
  atsSaveOptimized: (id: string, optimizedText: string, label?: string, atsScore?: number) =>
    _api.post<ResumeVersion>(`/resumes/${id}/ats-save-optimized`, {
      optimized_text: optimizedText,
      label,
      ats_score: atsScore,
    }),
};

export const coverLetterApi = {
  upload: (file: File, label?: string, linked_snapshot_id?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    if (label) fd.append("label", label);
    if (linked_snapshot_id) fd.append("linked_snapshot_id", linked_snapshot_id);
    return _api.post<CoverLetterVersion>("/cover-letters/upload", fd);
  },
  paste: (text: string, label?: string, linked_snapshot_id?: string) =>
    _api.post<CoverLetterVersion>("/cover-letters/paste", { text, label, linked_snapshot_id }),
  generate: (req: GenerateCoverLetterRequest) =>
    _api.post<CoverLetterVersion>("/cover-letters/generate", req),
  list: () => _api.get<CoverLetterVersion[]>("/cover-letters"),
  get: (id: string) => _api.get<CoverLetterVersion>(`/cover-letters/${id}`),
};

export const analyticsApi = {
  funnel: () => _api.get<FunnelItem[]>("/analytics/funnel"),
  scoreDistribution: () => _api.get("/analytics/score-distribution"),
  skillGrowth: () => _api.get<SkillGrowthItem[]>("/analytics/skill-growth"),
  responseRate: () => _api.get("/analytics/response-rate"),
};

export const interviewApi = {
  list: (snapshotId: string) => _api.get<InterviewSession[]>(`/applications/${snapshotId}/interviews`),
  create: (snapshotId: string, data: Partial<InterviewSession>) =>
    _api.post<InterviewSession>(`/applications/${snapshotId}/interviews`, data),
};

export const jobsApi = {
  list: (params?: { title?: string; location?: string; company?: string; salary?: string; query?: string; signal?: AbortSignal }) => {
    const { signal, ...query } = params || {};
    return _api.get<any[]>("/jobs", { params: query, signal });
  },
  get: (id: string) => _api.get<any>(`/jobs/${id}`),
  getMatch: (id: string) => _api.get<any>(`/jobs/${id}/match`),
  getRecommended: () => _api.get<any[]>("/jobs/recommended"),
};

export const profileApi = {
  get: () => _api.get<UserProfile>("/profile"),
  update: (data: Partial<UserProfileBase>) => _api.put<UserProfile>("/profile", data),
};

export const prepApi = {
  listApplications: () => _api.get<{ items: any[]; total: number }>("/prep/applications"),
  generate: (snapshotId: string, mode: string, resumeId?: string) =>
    _api.post<any>(`/prep/${snapshotId}/generate`, { mode, resume_id: resumeId }),
};

// ── Default Export (Grouped API) ──────────────────────────────
export const api = {
  auth: authApi,
  snapshots: snapshotApi,
  resumes: resumeApi,
  coverLetters: coverLetterApi,
  analytics: analyticsApi,
  interviews: interviewApi,
  jobs: jobsApi,
  profile: profileApi,
  prep: prepApi,
};

export default api;
