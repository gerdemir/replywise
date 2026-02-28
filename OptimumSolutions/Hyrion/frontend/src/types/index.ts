export interface User {
    id: string;
    email: string;
    full_name: string | null;
    is_active: boolean;
    created_at: string;
}

export interface PaginatedResponse<T> {
    items: T[];
    next_cursor: string | null;
    has_more: boolean;
}

export interface SnapshotListItem {
    id: string;
    job_title: string;
    company_name: string;
    application_status: string;
    applied_at: string;
    match_score: number;
}

export interface CreateSnapshotRequest {
    external_job_id?: string;
    job_title: string;
    company_name: string;
    job_location?: string;
    is_remote?: boolean;
    salary_min?: number;
    salary_max?: number;
    salary_currency?: string;
    raw_job_description: string;
    match_score: number;
    interview_probability: number;
    resume_version_id: string;
    cover_letter_version_id?: string;
    notes?: string;
}

export interface SnapshotDetail extends SnapshotListItem, CreateSnapshotRequest {
    user_id: string;
    jd_preview: string | null;
    structured_skills: Array<{ skill: string; required?: boolean }>;
}

export interface ResumeVersion {
    id: string;
    version_number: number;
    label: string | null;
    original_filename: string;
    created_at: string;
    is_ats_optimized: boolean;
    ats_score: number | null;
    parent_version_id: string | null;
}

export interface ATSAnalysisResult {
    overall_score: number;
    matched_keywords: string[];
    missing_keywords: string[];
    improvement_suggestions: string[];
    improved_bullets: string[];
    cover_letter_text: string;
}

export interface ATSAnalyzeRequest {
    job_description: string;
}

export interface ATSSaveRequest {
    optimized_text: string;
    label?: string;
    ats_score?: number;
}

export interface CoverLetterVersion {
    id: string;
    version_number: number;
    label: string | null;
    source: string;
    raw_text: string;
    word_count: number;
    created_at: string;
}

export interface GenerateCoverLetterRequest {
    snapshot_id: string;
    resume_version_id: string;
    tone: string;
    max_words: number;
    label?: string;
}

export interface InterviewPrepPlan {
    id: string;
    realignment_score: number;
    missing_skills: string[];
    generated_questions: Array<{
        question: string;
        category: string;
        difficulty: string;
        model_answer_hint: string;
    }>;
    prep_plan: string;
    computed_at: string;
}

export interface InterviewSession {
    id: string;
    round_number: number;
    interviewer_type: string;
    self_rating: number | null;
    outcome: string | null;
    notes: string | null;
    questions_asked: string[];
    created_at: string;
}

export interface FunnelItem {
    status: string;
    count: number;
}

export interface SkillGrowthItem {
    date: string;
    skill_count: number;
}

export interface IntegrityVerifyResult {
    valid: boolean;
    stored_hash: string;
    recomputed_hash: string;
}

export interface StatusHistoryItem {
    id: string;
    old_status: string | null;
    new_status: string;
    changed_at: string;
    note: string | null;
}

export interface ResumeDiff {
    version_a: number;
    version_b: number;
    text_diff: string[];
    skills_added: string[];
    skills_removed: string[];
    skills_common: string[];
}

export interface Skill {
    name: string;
    level?: string;
    years_of_experience?: number;
}

export interface Project {
    title: string;
    description?: string;
    technologies: string[];
    role?: string;
    start_date?: string;
    end_date?: string;
    link?: string;
}

export interface Education {
    institution: string;
    degree: string;
    field_of_study?: string;
    start_year?: string;
    end_year?: string;
    gpa?: string;
    description?: string;
}

export interface WorkExperience {
    company: string;
    role: string;
    location?: string;
    start_date?: string;
    end_date?: string;
    responsibilities: string[];
    technologies: string[];
}

export interface UserProfileBase {
    full_name?: string;
    phone?: string;
    location?: string;
    linkedin_url?: string;
    portfolio_url?: string;
    professional_summary?: string;
    skills: Skill[];
    projects: Project[];
    education: Education[];
    work_experience: WorkExperience[];
}

export interface UserProfile extends UserProfileBase {
    id: string;
    user_id: string;
    email: string;
    created_at: string;
    updated_at: string;
}

// ── Interview Prep ────────────────────────────────────────────
export type InterviewMode = 'text_practice' | 'phone_screening' | 'hiring_manager' | 'technical';

export interface PrepApplication {
    id: string;
    job_title: string;
    company_name: string;
    job_location: string | null;
    application_status: string;
    applied_at: string | null;
    match_score: number | null;
    interview_probability: number | null;
    structured_skills: Array<{ skill: string }>;
    jd_preview: string | null;
}

export interface PrepQuestion {
    id: string;
    category: string;
    question: string;
    hint_answer: string;
    difficulty: 'easy' | 'medium' | 'hard';
}

export interface PrepGenerateResponse {
    snapshot_id: string;
    job_title: string;
    company_name: string;
    mode: InterviewMode;
    intro: string;
    questions: PrepQuestion[];
}

