"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";

export default function JobDetailsPage() {
    const { id } = useParams();
    const router = useRouter();
    const [job, setJob] = useState<any>(null);
    const [matchData, setMatchData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const fetchJobData = async () => {
            try {
                const jobResponse = await api.jobs.get(id as string);
                setJob(jobResponse.data);

                // Try fetching match data - make it resilient
                try {
                    const matchResponse = await api.jobs.getMatch(id as string);
                    setMatchData(matchResponse.data);
                } catch (matchError: any) {
                    console.log("Match analysis unavailable:", matchError.message);
                }

            } catch (error: any) {
                console.error("Failed to fetch job details:", error);
                if (error.response?.status === 404) {
                    setJob(null);
                }
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchJobData();
    }, [id]);

    const handleSaveJob = async () => {
        setSaving(true);
        try {
            // Fetch resume id safely — it's optional, don't block saving if none exist
            let resumeVersionId: string | undefined = undefined;
            try {
                const resumes = await api.resumes.list();
                resumeVersionId = resumes.data?.[0]?.id;
            } catch {
                // No resume is fine — application can still be tracked
            }

            // Safely clamp scores to 0–1 range
            const rawScore = matchData?.overall_score ?? 0;
            const matchScore = Math.min(1, Math.max(0, rawScore / 100));
            const interviewProb = Math.min(1, Math.max(0, rawScore / 130));

            // Extract structured skills from job requirements if available
            const structuredSkills = (job.requirements || []).slice(0, 10).map((r: string) => ({ skill: r }));

            const payload: any = {
                job_title: job.title,
                company_name: job.company,
                job_location: job.location,
                raw_job_description: job.description || "No description provided",
                external_job_id: String(job.id),
                match_score: matchScore,
                interview_probability: interviewProb,
                structured_skills: structuredSkills,
                source_platform: "adzuna",
            };

            // Only include resume_version_id if we have one (it must be a valid UUID)
            if (resumeVersionId) {
                payload.resume_version_id = resumeVersionId;
            }

            await api.snapshots.create(payload);

            alert("✅ Application tracked! Find it in Interview Prep to start practicing.");
            router.push("/dashboard/applications");
        } catch (error: any) {
            console.error("Failed to save job:", error);
            const detail = error?.response?.data?.detail || "Unknown error";
            alert(`Failed to track application: ${detail}`);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div style={{ minHeight: "100vh", background: "#0a0e13", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 20 }}>
                <div className="discovery-spinner" />
                <p style={{ color: "rgba(255,255,255,0.4)", fontSize: 16 }}>Curating job details and matching against your profile...</p>
                <style jsx>{`
                    .discovery-spinner {
                        width: 40px; height: 40px; border: 3px solid rgba(62,207,142,0.1);
                        border-top: 3px solid #3ECF8E; border-radius: 50%; animation: spin 1s linear infinite;
                    }
                    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                `}</style>
            </div>
        );
    }

    if (!job) return <div style={{ padding: 40, textAlign: "center", color: "#FF5C5C" }}>Job not found</div>;

    return (
        <div style={{ minHeight: "100vh", background: "#0a0e13", color: "#fff", fontFamily: "Inter, sans-serif" }}>
            {/* Header */}
            <div style={{
                padding: "20px 28px", borderBottom: "1px solid rgba(255,255,255,0.06)",
                background: "rgba(10,14,19,0.8)", backdropFilter: "blur(10px)",
                display: "flex", alignItems: "center", gap: 16, position: "sticky", top: 0, zIndex: 10
            }}>
                <Link href="/dashboard/jobs" style={{
                    color: "rgba(255,255,255,0.4)", textDecoration: "none", display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 500
                }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
                    Back to Feed
                </Link>
            </div>

            <div style={{ padding: "40px 28px", maxWidth: 1100, margin: "0 auto" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 60, alignItems: "start" }}>
                    {/* Main Content */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
                        {/* Job Header Info */}
                        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
                            <div style={{
                                width: 88, height: 88, borderRadius: 24,
                                background: job.logo_color || "#334155",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 36, fontWeight: 800, color: "#fff",
                                border: "1px solid rgba(255,255,255,0.1)",
                                backgroundImage: "linear-gradient(135deg, rgba(255,255,255,0.1), transparent)",
                                flexShrink: 0
                            }}>
                                {job.company.charAt(0)}
                            </div>
                            <div style={{ flex: 1 }}>
                                <h1 style={{ fontSize: 42, fontWeight: 800, letterSpacing: "-0.04em", marginBottom: 12, lineHeight: 1.1 }}>
                                    {job.title}
                                </h1>
                                <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12, fontSize: 18, color: "rgba(255,255,255,0.5)" }}>
                                    <span style={{ color: "#fff", fontWeight: 600 }}>{job.company}</span>
                                    <span style={{ opacity: 0.3 }}>•</span>
                                    <span>{job.location}</span>
                                    <span style={{ opacity: 0.3 }}>•</span>
                                    <span style={{ fontSize: 14, padding: "4px 12px", borderRadius: 100, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                                        {job.type}
                                    </span>
                                </div>
                            </div>
                        </div>


                        <div style={{ display: "flex", flexDirection: "column", gap: 48 }}>
                            <section>
                                <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 20, letterSpacing: "-0.02em" }}>Job Description</h2>
                                <p style={{ fontSize: 17, lineHeight: 1.8, color: "rgba(255,255,255,0.75)", whiteSpace: "pre-wrap" }}>
                                    {(job.description || "").replace(/<[^>]*>?/gm, "")}
                                </p>
                            </section>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40 }}>
                                <section>
                                    <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Requirements</h2>
                                    <ul style={{ display: "flex", flexDirection: "column", gap: 14, paddingLeft: 0, listStyle: "none" }}>
                                        {(job.requirements.length > 0 ? job.requirements : ["Self-starter", "Problem solver", "Strong communication"]).map((req: string, i: number) => (
                                            <li key={i} style={{ fontSize: 16, color: "rgba(255,255,255,0.65)", display: "flex", gap: 12 }}>
                                                <span style={{ color: "rgba(255,255,255,0.2)" }}>•</span>
                                                {req}
                                            </li>
                                        ))}
                                    </ul>
                                </section>

                                <section>
                                    <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20 }}>Benefits</h2>
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                                        {(job.benefits.length > 0 ? job.benefits : ["Remote-first", "Health insurance", "Competitive salary"]).map((benefit: string, i: number) => (
                                            <span key={i} style={{
                                                padding: "10px 18px", borderRadius: 12, background: "rgba(255,255,255,0.03)",
                                                color: "rgba(255,255,255,0.85)", border: "1px solid rgba(255,255,255,0.08)", fontSize: 14, fontWeight: 500
                                            }}>
                                                {benefit}
                                            </span>
                                        ))}
                                    </div>
                                </section>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar / Actions */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 24, position: "sticky", top: 100 }}>
                        <div style={{
                            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
                            borderRadius: 32, padding: "32px", display: "flex", flexDirection: "column", gap: 24
                        }}>
                            <div>
                                <h3 style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 20 }}>Application Summary</h3>
                                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}>
                                        <span style={{ color: "rgba(255,255,255,0.4)" }}>Base Salary</span>
                                        <span style={{ fontWeight: 700 }}>{job.salary}</span>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15 }}>
                                        <span style={{ color: "rgba(255,255,255,0.4)" }}>Location</span>
                                        <span style={{ fontWeight: 700 }}>{job.location}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Divider */}
                        <div style={{ height: 1, background: "rgba(255,255,255,0.06)" }} />

                        {/* Match Analysis — compact sidebar version */}
                        <div>
                            <h3 style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 16 }}>Match Analysis</h3>
                            {matchData ? (
                                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                                    {/* Score row */}
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                        <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>Overall Match</span>
                                        <span style={{
                                            fontSize: 22, fontWeight: 900, letterSpacing: "-0.04em",
                                            color: matchData.overall_score >= 75 ? "#3ECF8E" : matchData.overall_score >= 50 ? "#F5A623" : "#FF5C5C"
                                        }}>{matchData.overall_score}%</span>
                                    </div>
                                    {/* Score bar */}
                                    <div style={{ height: 6, borderRadius: 99, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                                        <div style={{
                                            height: "100%", borderRadius: 99,
                                            width: `${matchData.overall_score}%`,
                                            background: matchData.overall_score >= 75 ? "#3ECF8E" : matchData.overall_score >= 50 ? "#F5A623" : "#FF5C5C",
                                            transition: "width 0.6s ease"
                                        }} />
                                    </div>
                                    {/* Matched skills */}
                                    {matchData.skill_breakdown.matched.length > 0 && (
                                        <div>
                                            <p style={{ fontSize: 11, fontWeight: 700, color: "#3ECF8E", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>✓ Matched</p>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                                {matchData.skill_breakdown.matched.slice(0, 6).map((s: string, i: number) => (
                                                    <span key={i} style={{ fontSize: 12, padding: "3px 10px", borderRadius: 8, background: "rgba(62,207,142,0.08)", color: "#3ECF8E", fontWeight: 600 }}>{s}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {/* Missing skills */}
                                    {matchData.missing_skills.length > 0 && (
                                        <div>
                                            <p style={{ fontSize: 11, fontWeight: 700, color: "#FF5C5C", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>✗ Gaps</p>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                                {matchData.missing_skills.slice(0, 5).map((s: string, i: number) => (
                                                    <span key={i} style={{ fontSize: 12, padding: "3px 10px", borderRadius: 8, background: "rgba(255,92,92,0.08)", color: "#FF5C5C", fontWeight: 600 }}>{s}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {/* Top tip */}
                                    {matchData.improvement_suggestions[0] && (
                                        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", lineHeight: 1.6, margin: 0, borderLeft: "2px solid rgba(245,166,35,0.4)", paddingLeft: 10 }}>
                                            {matchData.improvement_suggestions[0]}
                                        </p>
                                    )}
                                    {/* Data sources */}
                                    {matchData.data_sources_used?.length > 0 && (
                                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                                            {matchData.data_sources_used.map((src: string, i: number) => (
                                                <span key={i} style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", padding: "2px 7px", borderRadius: 5, background: "rgba(62,207,142,0.06)", color: "rgba(62,207,142,0.5)", border: "1px solid rgba(62,207,142,0.1)" }}>
                                                    {src.replace(/_/g, " ")}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                    <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", lineHeight: 1.6, margin: 0 }}>
                                        Add profile data or upload a resume to see your match score.
                                    </p>
                                    <div style={{ display: "flex", gap: 8 }}>
                                        <Link href="/dashboard/profile" style={{ flex: 1 }}>
                                            <button style={{ width: "100%", padding: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Fill Profile</button>
                                        </Link>
                                        <Link href="/dashboard/resumes" style={{ flex: 1 }}>
                                            <button style={{ width: "100%", padding: "8px", background: "rgba(62,207,142,0.1)", border: "1px solid rgba(62,207,142,0.2)", borderRadius: 10, color: "#3ECF8E", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Upload CV</button>
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                        {/* Divider */}
                        <div style={{ height: 1, background: "rgba(255,255,255,0.06)" }} />

                        {/* Action Buttons */}
                        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                            {job.apply_link && (
                                <a
                                    href={job.apply_link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                        width: "100%", padding: "16px", background: "#3ECF8E", borderRadius: 14,
                                        color: "#0a0e13", fontSize: 15, fontWeight: 800, cursor: "pointer", textDecoration: "none",
                                        transition: "all 0.2s ease", display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                                        boxShadow: "0 10px 30px rgba(62,207,142,0.2)"
                                    }}
                                >
                                    Apply Now
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="7" y1="17" x2="17" y2="7" /><polyline points="7 7 17 7 17 17" /></svg>
                                </a>
                            )}
                            <button
                                onClick={handleSaveJob}
                                disabled={saving}
                                style={{
                                    width: "100%", padding: "16px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14,
                                    color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer",
                                    transition: "all 0.2s ease", display: "flex", alignItems: "center", justifyContent: "center", gap: 10
                                }}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v13a2 2 0 0 1-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></svg>
                                {saving ? "Saving..." : "Track Application"}
                            </button>
                        </div>
                        <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", textAlign: "center", lineHeight: 1.5, margin: 0 }}>
                            Your application history and cover letters will be saved to your dashboard.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}


