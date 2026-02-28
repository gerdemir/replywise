"use client";
import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import type { PrepApplication, PrepQuestion, PrepGenerateResponse, InterviewMode } from "@/types";

// ─────────────────────────────────────────────────────────────
// Icons
// ─────────────────────────────────────────────────────────────
function MicIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
            <line x1="8" y1="23" x2="16" y2="23" />
        </svg>
    );
}
function PenIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
    );
}
function UsersIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    );
}
function CodeIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
        </svg>
    );
}
function ArrowLeftIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
        </svg>
    );
}
function ChevronDownIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 12 15 18 9" />
        </svg>
    );
}
function SpinnerIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            style={{ animation: "spin 1s linear infinite" }}>
            <line x1="12" y1="2" x2="12" y2="6" /><line x1="12" y1="18" x2="12" y2="22" />
            <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" /><line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
            <line x1="2" y1="12" x2="6" y2="12" /><line x1="18" y1="12" x2="22" y2="12" />
            <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" /><line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
        </svg>
    );
}
function BriefcaseIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        </svg>
    );
}
function CheckIcon() {
    return (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
        </svg>
    );
}

// ─────────────────────────────────────────────────────────────
// Mode Config
// ─────────────────────────────────────────────────────────────
const MODES: {
    id: InterviewMode;
    label: string;
    subtitle: string;
    icon: React.FC;
    color: string;
    bg: string;
    border: string;
    badge: string;
}[] = [
        {
            id: "text_practice",
            label: "Text Practice",
            subtitle: "Self-paced written prep with behavioral, role-specific & resume-based questions",
            icon: PenIcon,
            color: "#3ECF8E",
            bg: "rgba(62,207,142,0.08)",
            border: "rgba(62,207,142,0.25)",
            badge: "Most Popular",
        },
        {
            id: "phone_screening",
            label: "Phone Screening",
            subtitle: "Simulate a recruiter HR call with salary, availability, and experience questions",
            icon: MicIcon,
            color: "#4B91F7",
            bg: "rgba(75,145,247,0.08)",
            border: "rgba(75,145,247,0.25)",
            badge: "Recruiter Sim",
        },
        {
            id: "hiring_manager",
            label: "Hiring Manager",
            subtitle: "In-depth strategic interview with probing questions and project deep dives",
            icon: UsersIcon,
            color: "#F5A623",
            bg: "rgba(245,166,35,0.08)",
            border: "rgba(245,166,35,0.25)",
            badge: "Deep Dive",
        },
        {
            id: "technical",
            label: "Technical Interview",
            subtitle: "Tech-stack specific questions, system design, and scenario-based problems",
            icon: CodeIcon,
            color: "#9B8FFF",
            bg: "rgba(155,143,255,0.08)",
            border: "rgba(155,143,255,0.25)",
            badge: "Tech Focused",
        },
    ];

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
    applied: { label: "Applied", color: "#4B91F7", bg: "rgba(75,145,247,0.12)" },
    screening: { label: "Screening", color: "#F5A623", bg: "rgba(245,166,35,0.12)" },
    interview: { label: "Interview", color: "#3ECF8E", bg: "rgba(62,207,142,0.12)" },
    offer: { label: "Offer", color: "#3ECF8E", bg: "rgba(62,207,142,0.18)" },
    rejected: { label: "Rejected", color: "#FF5C5C", bg: "rgba(255,92,92,0.12)" },
    ghosted: { label: "Ghosted", color: "#6B7280", bg: "rgba(107,114,128,0.12)" },
};

const DIFF_CFG = { easy: { label: "Easy", color: "#3ECF8E" }, medium: { label: "Medium", color: "#F5A623" }, hard: { label: "Hard", color: "#FF7C7C" } };
const CATEGORY_COLORS: Record<string, string> = {
    "Behavioral": "#4B91F7", "Role-Specific": "#3ECF8E", "Resume-Based": "#F5A623",
    "Follow-Up Probing": "#9B8FFF", "Introduction": "#3ECF8E", "Experience": "#4B91F7",
    "Motivation": "#F5A623", "Logistics": "#FF7C7C", "Problem-Solving": "#4B91F7",
    "Project Deep Dive": "#3ECF8E", "Challenge": "#FF7C7C", "Leadership": "#F5A623",
    "Ownership": "#9B8FFF", "Why Company/Role": "#3ECF8E", "Strategic Thinking": "#4B91F7",
    "Probing Follow-Up": "#9B8FFF", "System Design": "#4B91F7", "Concepts": "#3ECF8E",
    "Scenario": "#F5A623", "Language": "#9B8FFF", "Framework": "#3ECF8E",
    "Database": "#F5A623", "Cloud": "#4B91F7", "DevOps": "#FF7C7C",
    "API": "#9B8FFF", "Caching": "#3ECF8E", "ML": "#F5A623",
};

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────

function AppCard({ app, active, onClick }: { app: PrepApplication; active: boolean; onClick: () => void }) {
    const status = app.application_status?.toLowerCase() || "applied";
    const cfg = STATUS_CFG[status] || STATUS_CFG.applied;
    const dateStr = app.applied_at ? new Date(app.applied_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
    const matchPct = app.match_score != null ? Math.round(app.match_score * 100) : null;

    return (
        <div
            onClick={onClick}
            style={{
                padding: "14px 16px", borderRadius: 12, cursor: "pointer",
                background: active ? "rgba(62,207,142,0.07)" : "rgba(255,255,255,0.02)",
                border: `1px solid ${active ? "rgba(62,207,142,0.3)" : "rgba(255,255,255,0.07)"}`,
                transition: "all 0.16s",
            }}
            onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
            onMouseLeave={e => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}
        >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, color: active ? "#fff" : "rgba(255,255,255,0.85)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {app.job_title}
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>
                        {app.company_name}
                    </div>
                </div>
                <div style={{ padding: "3px 8px", borderRadius: 100, background: cfg.bg, color: cfg.color, fontSize: 10.5, fontWeight: 700, flexShrink: 0, whiteSpace: "nowrap" }}>
                    {cfg.label}
                </div>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 8, alignItems: "center" }}>
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>{dateStr}</span>
                {matchPct != null && (
                    <span style={{ fontSize: 11, color: matchPct >= 80 ? "#3ECF8E" : matchPct >= 60 ? "#F5A623" : "#FF7C7C", fontWeight: 600 }}>
                        {matchPct}% match
                    </span>
                )}
            </div>
        </div>
    );
}

function ModeCard({ mode, onSelect }: { mode: typeof MODES[0]; onSelect: () => void }) {
    const [hovered, setHovered] = useState(false);
    return (
        <div
            onClick={onSelect}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                padding: "20px 22px", borderRadius: 16, cursor: "pointer",
                background: hovered ? mode.bg : "rgba(255,255,255,0.02)",
                border: `1px solid ${hovered ? mode.border : "rgba(255,255,255,0.07)"}`,
                transition: "all 0.18s",
                position: "relative", overflow: "hidden",
            }}
        >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                <div style={{
                    width: 42, height: 42, borderRadius: 12, flexShrink: 0,
                    background: mode.bg, border: `1px solid ${mode.border}`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: mode.color, transition: "all 0.18s",
                }}>
                    <mode.icon />
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 14.5, color: "#fff" }}>{mode.label}</span>
                        <span style={{ padding: "2px 7px", borderRadius: 100, fontSize: 10, fontWeight: 700, background: mode.bg, color: mode.color, border: `1px solid ${mode.border}` }}>
                            {mode.badge}
                        </span>
                    </div>
                    <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.45)", lineHeight: 1.55, margin: 0 }}>
                        {mode.subtitle}
                    </p>
                </div>
                <div style={{ color: "rgba(255,255,255,0.3)", flexShrink: 0, paddingTop: 2, transition: "transform 0.18s", transform: hovered ? "rotate(-90deg)" : "none" }}>
                    <ChevronDownIcon />
                </div>
            </div>
        </div>
    );
}

function QuestionCard({ q, index, mode, userAnswer, onAnswerChange }: {
    q: PrepQuestion; index: number; mode: InterviewMode;
    userAnswer?: string; onAnswerChange?: (val: string) => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const diffCfg = DIFF_CFG[q.difficulty] || DIFF_CFG.medium;
    const catColor = CATEGORY_COLORS[q.category] || "#6B7280";

    return (
        <div style={{
            background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 14, overflow: "hidden", transition: "border-color 0.15s",
        }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"}
        >
            <div style={{ padding: "16px 18px" }}>
                {/* Header row */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div style={{
                        width: 28, height: 28, borderRadius: 8, background: "rgba(255,255,255,0.07)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.5)", flexShrink: 0,
                    }}>
                        {index + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", gap: 6, marginBottom: 7, flexWrap: "wrap" }}>
                            <span style={{ padding: "2px 8px", borderRadius: 100, fontSize: 10.5, fontWeight: 600, background: `${catColor}18`, color: catColor, border: `1px solid ${catColor}30` }}>
                                {q.category}
                            </span>
                            <span style={{ padding: "2px 8px", borderRadius: 100, fontSize: 10.5, fontWeight: 600, background: "rgba(255,255,255,0.06)", color: diffCfg.color }}>
                                {diffCfg.label}
                            </span>
                        </div>
                        <div style={{ fontSize: 14, color: "rgba(255,255,255,0.88)", lineHeight: 1.6, fontWeight: 500 }}>
                            {q.question}
                        </div>
                    </div>
                </div>

                {/* Hint toggle */}
                <div style={{ marginTop: 12, marginLeft: 40 }}>
                    <button
                        onClick={() => setExpanded(!expanded)}
                        style={{
                            background: "none", border: "none", cursor: "pointer", padding: "4px 0",
                            fontSize: 12, color: "rgba(255,255,255,0.35)", display: "flex", alignItems: "center", gap: 5,
                            fontFamily: "inherit",
                        }}
                    >
                        <span style={{ display: "inline-flex", transform: expanded ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}>
                            <ChevronDownIcon />
                        </span>
                        {expanded ? "Hide hint" : "Show model answer hint"}
                    </button>

                    {expanded && (
                        <div style={{
                            marginTop: 8, padding: "12px 14px", borderRadius: 10,
                            background: "rgba(62,207,142,0.06)", border: "1px solid rgba(62,207,142,0.15)",
                            fontSize: 12.5, color: "rgba(255,255,255,0.65)", lineHeight: 1.65,
                            animation: "fadeIn 0.2s ease",
                        }}>
                            <span style={{ color: "#3ECF8E", fontWeight: 600, display: "block", marginBottom: 4, fontSize: 10.5, letterSpacing: "0.06em", textTransform: "uppercase" }}>
                                💡 Key Points to Cover
                            </span>
                            {q.hint_answer}
                        </div>
                    )}
                </div>
            </div>

            {/* Text answer area — only for text_practice mode */}
            {mode === "text_practice" && (
                <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "14px 18px 14px 18px" }}>
                    <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.3)", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 6 }}>
                        Your Answer
                    </div>
                    <textarea
                        value={userAnswer || ""}
                        onChange={e => onAnswerChange?.(e.target.value)}
                        placeholder="Write your answer here... (auto-saved in session)"
                        rows={3}
                        style={{
                            width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                            borderRadius: 10, padding: "10px 12px", color: "rgba(255,255,255,0.8)",
                            fontSize: 13, lineHeight: 1.6, resize: "vertical", fontFamily: "inherit",
                            outline: "none", boxSizing: "border-box", transition: "border-color 0.15s",
                        }}
                        onFocus={e => e.target.style.borderColor = "rgba(62,207,142,0.35)"}
                        onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.08)"}
                    />
                    {userAnswer && userAnswer.trim().length > 10 && (
                        <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 5, fontSize: 11, color: "#3ECF8E" }}>
                            <CheckIcon /> Saved
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function QuestionsPanel({ data, onBack }: { data: PrepGenerateResponse; onBack: () => void }) {
    const modeCfg = MODES.find(m => m.id === data.mode)!;
    const [answers, setAnswers] = useState<Record<string, string>>({});

    // Group questions by category
    const categoryMap: Record<string, PrepQuestion[]> = {};
    for (const q of data.questions) {
        if (!categoryMap[q.category]) categoryMap[q.category] = [];
        categoryMap[q.category].push(q);
    }

    return (
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <style>{`
                @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>

            {/* Header */}
            <div style={{
                padding: "20px 28px", borderBottom: "1px solid rgba(255,255,255,0.06)",
                background: "rgba(10,14,19,0.8)", backdropFilter: "blur(10px)",
                position: "sticky", top: 0, zIndex: 10, display: "flex", alignItems: "center", gap: 14,
            }}>
                <button onClick={onBack} style={{
                    background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 8,
                    padding: "7px", cursor: "pointer", color: "rgba(255,255,255,0.5)", display: "flex",
                }}>
                    <ArrowLeftIcon />
                </button>
                <div style={{
                    width: 36, height: 36, borderRadius: 10, background: modeCfg.bg,
                    border: `1px solid ${modeCfg.border}`, display: "flex", alignItems: "center",
                    justifyContent: "center", color: modeCfg.color,
                }}>
                    <modeCfg.icon />
                </div>
                <div>
                    <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.02em" }}>
                        {modeCfg.label}
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                        {data.job_title} · {data.company_name} · {data.questions.length} questions
                    </div>
                </div>
            </div>

            {/* Intro */}
            <div style={{ padding: "20px 28px 0" }}>
                <div style={{
                    padding: "14px 16px", borderRadius: 12,
                    background: modeCfg.bg, border: `1px solid ${modeCfg.border}`,
                    fontSize: 13, color: "rgba(255,255,255,0.65)", lineHeight: 1.6,
                }}>
                    <span style={{ color: modeCfg.color, fontWeight: 700 }}>
                        {data.mode === "text_practice" ? "📝" : data.mode === "phone_screening" ? "📞" : data.mode === "hiring_manager" ? "🎯" : "💻"}{" "}
                    </span>
                    {data.intro}
                </div>
            </div>

            {/* Questions */}
            <div style={{ padding: "20px 28px", display: "flex", flexDirection: "column", gap: 12 }}>
                {data.questions.map((q, i) => (
                    <div key={q.id} style={{ animation: `fadeIn 0.3s ease ${i * 0.04}s both` }}>
                        <QuestionCard
                            q={q}
                            index={i}
                            mode={data.mode}
                            userAnswer={answers[q.id]}
                            onAnswerChange={val => setAnswers(prev => ({ ...prev, [q.id]: val }))}
                        />
                    </div>
                ))}

                {/* Summary for text practice */}
                {data.mode === "text_practice" && (
                    <div style={{
                        marginTop: 12, padding: "16px 18px", borderRadius: 14,
                        background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)",
                        textAlign: "center",
                    }}>
                        <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.35)" }}>
                            {Object.values(answers).filter(a => a.trim().length > 10).length} / {data.questions.length} questions answered
                        </div>
                        <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 10, marginTop: 8 }}>
                            <div style={{
                                height: 3, borderRadius: 10, background: "#3ECF8E",
                                width: `${(Object.values(answers).filter(a => a.trim().length > 10).length / data.questions.length) * 100}%`,
                                transition: "width 0.4s ease",
                            }} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────
export default function InterviewPrepPage() {
    const [apps, setApps] = useState<PrepApplication[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedApp, setSelectedApp] = useState<PrepApplication | null>(null);
    const [generating, setGenerating] = useState(false);
    const [generatingMode, setGeneratingMode] = useState<InterviewMode | null>(null);
    const [questionsData, setQuestionsData] = useState<PrepGenerateResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await api.prep.listApplications();
                setApps(res.data.items);
                if (res.data.items.length > 0) setSelectedApp(res.data.items[0]);
            } catch {
                setError("Could not load your applications. Make sure you've applied to at least one job.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handleSelectMode = async (mode: InterviewMode) => {
        if (!selectedApp || generating) return;
        setGenerating(true);
        setGeneratingMode(mode);
        setQuestionsData(null);
        setError(null);
        try {
            const res = await api.prep.generate(selectedApp.id, mode);
            setQuestionsData(res.data as PrepGenerateResponse);
        } catch (err: any) {
            const msg = err?.response?.data?.detail || "Failed to generate questions. Please try again.";
            setError(msg);
        } finally {
            setGenerating(false);
            setGeneratingMode(null);
        }
    };

    // If showing questions, use full-page layout
    if (questionsData) {
        return (
            <div style={{ minHeight: "100vh", background: "#0a0e13" }}>
                <QuestionsPanel data={questionsData} onBack={() => setQuestionsData(null)} />
            </div>
        );
    }

    return (
        <div style={{ minHeight: "100vh", background: "#0a0e13" }}>
            <style>{`@keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } } @keyframes spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } } @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>

            {/* Topbar */}
            <div style={{
                padding: "20px 28px", borderBottom: "1px solid rgba(255,255,255,0.06)",
                background: "rgba(10,14,19,0.8)", backdropFilter: "blur(10px)",
                position: "sticky", top: 0, zIndex: 10,
                display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
                <div>
                    <h1 style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.03em" }}>Interview Prep</h1>
                    <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>
                        Select an applied job, then choose an interview mode to generate tailored questions
                    </p>
                </div>
                <div style={{
                    padding: "7px 14px", borderRadius: 10, background: "rgba(62,207,142,0.08)",
                    border: "1px solid rgba(62,207,142,0.2)", fontSize: 12.5, color: "#3ECF8E", fontWeight: 600,
                }}>
                    {apps.length} application{apps.length !== 1 ? "s" : ""}
                </div>
            </div>

            {loading ? (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, gap: 10, color: "rgba(255,255,255,0.4)" }}>
                    <SpinnerIcon /> Loading your applications...
                </div>
            ) : apps.length === 0 ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 400, gap: 16 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.3)" }}>
                        <BriefcaseIcon />
                    </div>
                    <div style={{ textAlign: "center" }}>
                        <div style={{ fontSize: 16, fontWeight: 600, color: "rgba(255,255,255,0.7)" }}>No applications yet</div>
                        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", marginTop: 6 }}>
                            When you click "Yes, I Applied This Job" on a job listing,<br />it will appear here for interview prep.
                        </div>
                    </div>
                    <a href="/dashboard/jobs" style={{
                        padding: "10px 20px", background: "#3ECF8E", color: "#0a0e13",
                        borderRadius: 10, fontWeight: 700, fontSize: 13.5, textDecoration: "none",
                        transition: "opacity 0.15s",
                    }}>
                        Browse Jobs →
                    </a>
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 0, minHeight: "calc(100vh - 65px)" }}>
                    {/* Left sidebar — job list */}
                    <div style={{
                        borderRight: "1px solid rgba(255,255,255,0.06)",
                        padding: "20px 16px", display: "flex", flexDirection: "column", gap: 6,
                        overflowY: "auto", maxHeight: "calc(100vh - 65px)", position: "sticky", top: 65,
                    }}>
                        <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.3)", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6, paddingLeft: 4 }}>
                            Applied Jobs
                        </div>
                        {apps.map(app => (
                            <AppCard
                                key={app.id}
                                app={app}
                                active={selectedApp?.id === app.id}
                                onClick={() => { setSelectedApp(app); setQuestionsData(null); setError(null); }}
                            />
                        ))}
                    </div>

                    {/* Right content */}
                    <div style={{ padding: "28px", display: "flex", flexDirection: "column", gap: 24, overflowY: "auto" }}>
                        {selectedApp && (
                            <>
                                {/* Selected job header */}
                                <div style={{
                                    padding: "20px 22px", borderRadius: 16,
                                    background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)",
                                    display: "flex", alignItems: "center", gap: 16,
                                }}>
                                    <div style={{
                                        width: 48, height: 48, borderRadius: 14, flexShrink: 0,
                                        background: `hsl(${Math.abs(selectedApp.company_name.charCodeAt(0) * 5) % 360}, 50%, 25%)`,
                                        display: "flex", alignItems: "center", justifyContent: "center",
                                        fontSize: 20, fontWeight: 800, color: "#fff",
                                        border: "1px solid rgba(255,255,255,0.1)",
                                    }}>
                                        {selectedApp.company_name.charAt(0).toUpperCase()}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.02em" }}>
                                            {selectedApp.job_title}
                                        </div>
                                        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginTop: 2 }}>
                                            {selectedApp.company_name}
                                            {selectedApp.job_location ? ` · ${selectedApp.job_location}` : ""}
                                        </div>
                                    </div>
                                    {selectedApp.structured_skills && selectedApp.structured_skills.length > 0 && (
                                        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", maxWidth: 220, justifyContent: "flex-end" }}>
                                            {selectedApp.structured_skills.slice(0, 4).map((s, i) => (
                                                <span key={i} style={{
                                                    padding: "3px 9px", borderRadius: 100, fontSize: 11, fontWeight: 600,
                                                    background: "rgba(62,207,142,0.1)", color: "#3ECF8E",
                                                    border: "1px solid rgba(62,207,142,0.2)",
                                                }}>
                                                    {s.skill}
                                                </span>
                                            ))}
                                            {selectedApp.structured_skills.length > 4 && (
                                                <span style={{ padding: "3px 9px", borderRadius: 100, fontSize: 11, color: "rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.05)" }}>
                                                    +{selectedApp.structured_skills.length - 4}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Mode heading */}
                                <div>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.5)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 14 }}>
                                        Choose Interview Mode
                                    </div>
                                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                        {MODES.map(mode => (
                                            <div key={mode.id} style={{ position: "relative" }}>
                                                <ModeCard mode={mode} onSelect={() => handleSelectMode(mode.id)} />
                                                {generating && generatingMode === mode.id && (
                                                    <div style={{
                                                        position: "absolute", inset: 0, borderRadius: 16,
                                                        background: "rgba(10,14,19,0.7)", backdropFilter: "blur(4px)",
                                                        display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                                                        color: mode.color, fontSize: 13, fontWeight: 600,
                                                    }}>
                                                        <SpinnerIcon /> Generating questions...
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Error state */}
                                {error && (
                                    <div style={{
                                        padding: "14px 16px", borderRadius: 12,
                                        background: "rgba(255,92,92,0.08)", border: "1px solid rgba(255,92,92,0.2)",
                                        fontSize: 13, color: "#FF8080",
                                    }}>
                                        ⚠️ {error}
                                    </div>
                                )}

                                {/* Tip box */}
                                <div style={{
                                    padding: "14px 16px", borderRadius: 12,
                                    background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
                                    fontSize: 12.5, color: "rgba(255,255,255,0.3)", lineHeight: 1.6,
                                }}>
                                    <span style={{ color: "rgba(255,255,255,0.5)", fontWeight: 600 }}>💡 Pro tip:</span>{" "}
                                    Start with <span style={{ color: "#3ECF8E" }}>Text Practice</span> to write out your answers, then use{" "}
                                    <span style={{ color: "#F5A623" }}>Hiring Manager</span> to stress-test your thinking.
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
