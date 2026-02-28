"""
Interview Preparation Service — generates tailored questions for 4 interview modes.

Modes:
  1. text_practice      — Self-paced written prep with behavioral + role + resume-based questions
  2. phone_screening    — Recruiter HR call simulation (short, high-level)
  3. hiring_manager     — In-depth strategic interview with probing follow-ups
  4. technical          — Tech/tool-specific and scenario-based questions

Uses OpenAI when available, falls back to intelligent templated questions otherwise.
"""
from __future__ import annotations

import json
import logging
import uuid
from typing import Any, Optional

from app.config import settings

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────────────────────

async def generate_prep_questions(
    mode: str,
    job_title: str,
    company_name: str,
    job_description: str,
    structured_skills: list[dict],
    resume_text: str = "",
    profile_data: Optional[dict] = None,
) -> dict:
    """
    Generate interview questions for the given mode.

    Returns:
        {
            "mode": str,
            "questions": [{"id", "category", "question", "hint_answer", "difficulty"}],
            "intro": str,
        }
    """
    mode = mode.lower().strip()
    valid_modes = {"text_practice", "phone_screening", "hiring_manager", "technical"}
    if mode not in valid_modes:
        raise ValueError(f"Invalid mode '{mode}'. Must be one of {valid_modes}")

    skills = [s.get("skill", "") for s in (structured_skills or []) if s.get("skill")]

    # Use OpenAI if key is configured
    if settings.OPENAI_API_KEY:
        try:
            return await _generate_with_openai(
                mode=mode,
                job_title=job_title,
                company_name=company_name,
                job_description=job_description,
                skills=skills,
                resume_text=resume_text,
                profile_data=profile_data,
            )
        except Exception as e:
            logger.warning(f"OpenAI question generation failed, using templates: {e}")

    # Fall back to templated questions
    return _generate_from_templates(
        mode=mode,
        job_title=job_title,
        company_name=company_name,
        job_description=job_description,
        skills=skills,
        resume_text=resume_text,
        profile_data=profile_data,
    )


# ─────────────────────────────────────────────────────────────
# OpenAI Generation
# ─────────────────────────────────────────────────────────────

async def _generate_with_openai(
    mode: str,
    job_title: str,
    company_name: str,
    job_description: str,
    skills: list[str],
    resume_text: str,
    profile_data: Optional[dict],
) -> dict:
    from openai import AsyncOpenAI

    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    mode_prompts = {
        "text_practice": _prompt_text_practice,
        "phone_screening": _prompt_phone_screening,
        "hiring_manager": _prompt_hiring_manager,
        "technical": _prompt_technical,
    }

    prompt_fn = mode_prompts[mode]
    system_prompt, user_prompt = prompt_fn(
        job_title=job_title,
        company_name=company_name,
        job_description=job_description[:2000],
        skills=skills,
        resume_text=resume_text[:3000] if resume_text else "",
        profile_data=profile_data,
    )

    response = await client.chat.completions.create(
        model=settings.CHAT_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.7,
        max_tokens=2000,
    )

    content = response.choices[0].message.content
    parsed = json.loads(content)

    # Normalize to standard format
    questions = []
    for i, q in enumerate(parsed.get("questions", [])):
        questions.append({
            "id": str(uuid.uuid4()),
            "category": q.get("category", "General"),
            "question": q.get("question", ""),
            "hint_answer": q.get("hint_answer", q.get("model_answer_hint", "")),
            "difficulty": q.get("difficulty", "medium"),
        })

    return {
        "mode": mode,
        "intro": parsed.get("intro", _mode_intro(mode, company_name)),
        "questions": questions,
    }


# ─────────────────────────────────────────────────────────────
# OpenAI Prompts
# ─────────────────────────────────────────────────────────────

def _prompt_text_practice(job_title, company_name, job_description, skills, resume_text, profile_data):
    system = (
        "You are an expert career coach specializing in interview preparation. "
        "Generate a comprehensive set of interview questions for a candidate to practice at their own pace. "
        "Return ONLY valid JSON with this exact shape: "
        '{"intro": "...", "questions": [{"category": "...", "question": "...", "hint_answer": "...", "difficulty": "easy|medium|hard"}]}'
    )
    user = (
        f"Job Title: {job_title}\n"
        f"Company: {company_name}\n"
        f"Job Description: {job_description}\n"
        f"Candidate Skills: {', '.join(skills) if skills else 'Not provided'}\n"
        f"Resume Excerpt: {resume_text[:1500] if resume_text else 'Not provided'}\n\n"
        "Generate 12-15 questions covering these categories:\n"
        "- Behavioral (tell me about a time...)\n"
        "- Role-specific (based on the job description)\n"
        "- Resume-based (referencing specific resume experience)\n"
        "- Follow-up probing (deeper dive questions)\n\n"
        "For each question, provide a detailed hint_answer with key points to cover. "
        "Vary difficulties. Make questions highly specific to this role and company."
    )
    return system, user


def _prompt_phone_screening(job_title, company_name, job_description, skills, resume_text, profile_data):
    system = (
        "You are a recruiter conducting a phone screening call. "
        "Generate realistic phone screening questions. "
        "Return ONLY valid JSON: "
        '{"intro": "...", "questions": [{"category": "...", "question": "...", "hint_answer": "...", "difficulty": "easy|medium|hard"}]}'
    )
    user = (
        f"Job Title: {job_title}\n"
        f"Company: {company_name}\n"
        f"Job Description (summary): {job_description[:800]}\n\n"
        "Generate 8-10 phone screening questions covering:\n"
        "- Quick resume summary request\n"
        "- Years of relevant experience\n"
        "- Salary expectations\n"
        "- Work authorization / visa status\n"
        "- Availability / start date\n"
        "- Why interested in this company\n"
        "- High-level technical fit questions\n\n"
        "Keep questions short and conversational. hint_answer should suggest key talking points."
    )
    return system, user


def _prompt_hiring_manager(job_title, company_name, job_description, skills, resume_text, profile_data):
    system = (
        "You are a senior hiring manager conducting a strategic interview. "
        "Generate deep, probing interview questions. "
        "Return ONLY valid JSON: "
        '{"intro": "...", "questions": [{"category": "...", "question": "...", "hint_answer": "...", "difficulty": "easy|medium|hard"}]}'
    )
    user = (
        f"Job Title: {job_title}\n"
        f"Company: {company_name}\n"
        f"Job Description: {job_description}\n"
        f"Candidate Skills: {', '.join(skills) if skills else 'Not provided'}\n"
        f"Resume/Experience: {resume_text[:1500] if resume_text else 'Not provided'}\n\n"
        "Generate 10-12 hiring manager interview questions covering:\n"
        "- Problem-solving scenarios specific to this role\n"
        "- Project deep dives (walk me through...)\n"
        "- Challenge & failure questions (STAR format)\n"
        "- Leadership and ownership examples\n"
        "- Why this company / why this specific role\n"
        "- Strategic thinking and impact questions\n\n"
        "Include probing follow-up questions. Make them challenging and role-specific."
    )
    return system, user


def _prompt_technical(job_title, company_name, job_description, skills, resume_text, profile_data):
    system = (
        "You are a senior technical interviewer. "
        "Generate technical interview questions tailored to the candidate's specific stack. "
        "Return ONLY valid JSON: "
        '{"intro": "...", "questions": [{"category": "...", "question": "...", "hint_answer": "...", "difficulty": "easy|medium|hard"}]}'
    )

    years_exp = ""
    if profile_data and profile_data.get("work_experience"):
        years_exp = f"Years of experience: approximately {len(profile_data['work_experience'])} positions"

    user = (
        f"Job Title: {job_title}\n"
        f"Company: {company_name}\n"
        f"Job Description: {job_description}\n"
        f"Technical Skills: {', '.join(skills) if skills else 'Not specified'}\n"
        f"{years_exp}\n\n"
        "Generate 12-15 technical questions including:\n"
        "- Tool/framework-specific questions (based on skills above)\n"
        "- System design / architecture scenarios\n"
        "- Coding logic and problem-solving questions\n"
        "- Case studies or data scenarios (if relevant)\n"
        "- Debugging / troubleshooting scenarios\n\n"
        "Adapt difficulty to the seniority implied by the job title. "
        "No generic questions — every question must relate to the tech stack or role context. "
        "hint_answer should include key concepts, patterns, or talking points."
    )
    return system, user


# ─────────────────────────────────────────────────────────────
# Template-Based Fallback
# ─────────────────────────────────────────────────────────────

def _generate_from_templates(
    mode: str,
    job_title: str,
    company_name: str,
    job_description: str,
    skills: list[str],
    resume_text: str,
    profile_data: Optional[dict],
) -> dict:
    generators = {
        "text_practice": _templates_text_practice,
        "phone_screening": _templates_phone_screening,
        "hiring_manager": _templates_hiring_manager,
        "technical": _templates_technical,
    }
    questions_raw = generators[mode](job_title, company_name, skills)
    questions = [
        {
            "id": str(uuid.uuid4()),
            "category": q["category"],
            "question": q["question"],
            "hint_answer": q["hint_answer"],
            "difficulty": q.get("difficulty", "medium"),
        }
        for q in questions_raw
    ]
    return {
        "mode": mode,
        "intro": _mode_intro(mode, company_name),
        "questions": questions,
    }


def _mode_intro(mode: str, company_name: str) -> str:
    intros = {
        "text_practice": (
            f"Practice answering these questions at your own pace. "
            f"Write your answers below to prepare for your {company_name} interview."
        ),
        "phone_screening": (
            f"Simulate a 20-minute recruiter call for {company_name}. "
            "Keep answers concise and professional."
        ),
        "hiring_manager": (
            f"Prepare for a strategic conversation with the hiring manager at {company_name}. "
            "Use STAR format and be ready to dive deep."
        ),
        "technical": (
            f"Sharpen your technical skills for the {company_name} interview. "
            "Focus on concepts, trade-offs, and real-world application."
        ),
    }
    return intros.get(mode, f"Prepare for your {company_name} interview.")


def _templates_text_practice(job_title: str, company_name: str, skills: list[str]) -> list[dict]:
    skill_str = skills[0] if skills else "your primary skill"
    skill2 = skills[1] if len(skills) > 1 else "relevant tools"
    return [
        {
            "category": "Behavioral",
            "question": "Tell me about a time you had to manage competing priorities. How did you decide what to tackle first?",
            "hint_answer": "Use STAR format. Emphasize your prioritization framework, communication with stakeholders, and the outcome.",
            "difficulty": "medium",
        },
        {
            "category": "Behavioral",
            "question": "Describe a situation where you had to work with a difficult team member. How did you handle it?",
            "hint_answer": "Focus on empathy, communication, and the actions you took to resolve the conflict without escalating.",
            "difficulty": "medium",
        },
        {
            "category": "Behavioral",
            "question": "Tell me about a project you're most proud of and why.",
            "hint_answer": "Highlight your specific contribution, the impact (metrics if possible), and what made it challenging.",
            "difficulty": "easy",
        },
        {
            "category": "Role-Specific",
            "question": f"How do you stay current with the latest developments in {skill_str} and the broader {job_title} landscape?",
            "hint_answer": "Mention specific resources: conferences, newsletters, open source, side projects, online courses.",
            "difficulty": "easy",
        },
        {
            "category": "Role-Specific",
            "question": f"What's the most complex {skill_str} challenge you've solved, and how did you approach it?",
            "hint_answer": "Walk through the problem, your diagnosis process, the solution you built, and any trade-offs you made.",
            "difficulty": "hard",
        },
        {
            "category": "Role-Specific",
            "question": f"How would you explain {skill2} to a non-technical stakeholder?",
            "hint_answer": "Use an analogy. Show that you can simplify complex concepts and communicate cross-functionally.",
            "difficulty": "easy",
        },
        {
            "category": "Resume-Based",
            "question": "Walk me through your career progression and what led you to this opportunity at " + company_name + ".",
            "hint_answer": "Create a narrative arc: each role prepared you for the next. End with why this role is the logical next step.",
            "difficulty": "easy",
        },
        {
            "category": "Resume-Based",
            "question": "Tell me about a time your work had a measurable impact. What metrics can you share?",
            "hint_answer": "Quantify wherever possible — percentages, dollar values, time saved, users impacted.",
            "difficulty": "medium",
        },
        {
            "category": "Follow-Up Probing",
            "question": "You mentioned a challenging project — if you could go back, what would you do differently?",
            "hint_answer": "Show self-awareness and growth mindset. Avoid being too self-critical; frame it as a learning.",
            "difficulty": "medium",
        },
        {
            "category": "Follow-Up Probing",
            "question": f"How do you approach a situation where you disagree with your manager's technical direction?",
            "hint_answer": "Demonstrate that you advocate with data and respect, then commit to the decision once made.",
            "difficulty": "hard",
        },
        {
            "category": "Follow-Up Probing",
            "question": f"What's your biggest professional weakness, and what are you actively doing to address it?",
            "hint_answer": "Be genuine. Pick a real development area and show concrete steps you're taking to improve.",
            "difficulty": "medium",
        },
        {
            "category": "Behavioral",
            "question": "Describe the most ambiguous or unclear project you worked on. How did you bring clarity to it?",
            "hint_answer": "Highlight how you asked questions, gathered requirements, aligned stakeholders, and broke down the problem.",
            "difficulty": "hard",
        },
    ]


def _templates_phone_screening(job_title: str, company_name: str, skills: list[str]) -> list[dict]:
    return [
        {
            "category": "Introduction",
            "question": "Can you give me a quick 2-minute summary of your background and what you're currently looking for?",
            "hint_answer": "Prepare a crisp elevator pitch: current role, key accomplishments, why you're exploring, and what excites you about this opportunity.",
            "difficulty": "easy",
        },
        {
            "category": "Experience",
            "question": f"How many years of experience do you have with the core skills required for this {job_title} role?",
            "hint_answer": "Be specific and honest. Mention your most relevant experience and any adjacent skills.",
            "difficulty": "easy",
        },
        {
            "category": "Motivation",
            "question": f"What attracted you to {company_name} and this specific role?",
            "hint_answer": "Research the company. Mention their mission, recent news, products, or culture. Connect it to your own career goals.",
            "difficulty": "easy",
        },
        {
            "category": "Logistics",
            "question": "What is your expected compensation range for this role?",
            "hint_answer": "Know your market rate. Give a range anchored slightly above your target. It's okay to ask for their range first.",
            "difficulty": "medium",
        },
        {
            "category": "Logistics",
            "question": "Are you authorized to work in the country where this role is based, or do you require visa sponsorship?",
            "hint_answer": "Be direct and honest. If you need sponsorship, mention it clearly and whether you've had sponsorship before.",
            "difficulty": "easy",
        },
        {
            "category": "Logistics",
            "question": "What is your earliest available start date?",
            "hint_answer": "Standard notice periods are 2 weeks. If you can be flexible, say so — it's often viewed positively.",
            "difficulty": "easy",
        },
        {
            "category": "Experience",
            "question": "Can you describe your most recent project and your specific contributions to it?",
            "hint_answer": "Keep it to 90 seconds. Situation → your role → outcome. Avoid jargon the recruiter may not understand.",
            "difficulty": "medium",
        },
        {
            "category": "Logistics",
            "question": "Are you currently interviewing with other companies? Where are you in those processes?",
            "hint_answer": "Be honest. Having competing interviews signals you're in demand. Mention if you have pending offers to create urgency.",
            "difficulty": "medium",
        },
        {
            "category": "Motivation",
            "question": "Why are you looking to leave your current role?",
            "hint_answer": "Focus on growth, new challenges, or alignment with your goals. Never badmouth your current employer.",
            "difficulty": "medium",
        },
    ]


def _templates_hiring_manager(job_title: str, company_name: str, skills: list[str]) -> list[dict]:
    return [
        {
            "category": "Problem-Solving",
            "question": f"Walk me through how you would approach a situation where a {job_title} project was significantly behind schedule.",
            "hint_answer": "Show your diagnostic process: identify root causes, assess trade-offs (scope/quality/time), communicate transparently, and course-correct.",
            "difficulty": "hard",
        },
        {
            "category": "Project Deep Dive",
            "question": "Tell me about the most complex project you've owned end-to-end. What were the key decisions and trade-offs?",
            "hint_answer": "Choose a project with clear impact. Highlight your architecture decisions, stakeholder management, and how you handled uncertainty.",
            "difficulty": "hard",
        },
        {
            "category": "Challenge",
            "question": "Describe a significant professional failure. What happened, and what did you learn from it?",
            "hint_answer": "Be honest and reflective. Show accountability — don't blame others. State concrete changes you made afterward.",
            "difficulty": "hard",
        },
        {
            "category": "Leadership",
            "question": "Tell me about a time you had to influence others without direct authority. How did you get buy-in?",
            "hint_answer": "Show empathy, data-driven persuasion, and relationship building. Describe the result and any lasting process changes.",
            "difficulty": "hard",
        },
        {
            "category": "Ownership",
            "question": "Describe a time you identified a problem before being asked to solve it. What did you do?",
            "hint_answer": "Proactivity and ownership are key. Describe how you spotted the issue, built a case, and drove the solution.",
            "difficulty": "medium",
        },
        {
            "category": "Why Company/Role",
            "question": f"Why {company_name} specifically? What is it about our mission and product that resonates with you?",
            "hint_answer": f"Research {company_name} deeply. Reference their recent product launches, mission statement, team culture, or news articles. Show genuine enthusiasm.",
            "difficulty": "easy",
        },
        {
            "category": "Why Company/Role",
            "question": f"Where do you see yourself in 3 years, and how does this {job_title} role fit into that path?",
            "hint_answer": "Align your growth trajectory with what this role offers. Show ambition but also that you plan to be deeply committed to this role first.",
            "difficulty": "medium",
        },
        {
            "category": "Strategic Thinking",
            "question": "If you were to start in this role tomorrow, what would your 30-60-90 day plan look like?",
            "hint_answer": "30 days: listen & learn. 60 days: identify quick wins. 90 days: propose strategic improvements. Be specific about what you'd prioritize.",
            "difficulty": "hard",
        },
        {
            "category": "Problem-Solving",
            "question": "How do you balance technical debt with shipping new features under tight deadlines?",
            "hint_answer": "Show you understand the business reality. Discuss prioritization frameworks and how you communicate tech debt risk to non-technical stakeholders.",
            "difficulty": "hard",
        },
        {
            "category": "Probing Follow-Up",
            "question": "You mentioned leading a project — how did you handle disagreements within the team about the technical approach?",
            "hint_answer": "Focus on structured decision-making: gathering evidence, running experiments, facilitating discussion, and committing as a team once decided.",
            "difficulty": "medium",
        },
    ]


def _templates_technical(job_title: str, company_name: str, skills: list[str]) -> list[dict]:
    # Build skill-specific questions
    questions = []
    generic = [
        {
            "category": "System Design",
            "question": "Design a URL shortening service like bit.ly. Walk through your architecture decisions.",
            "hint_answer": "Cover: API design, database choice (SQL vs NoSQL), hashing strategy, caching layer (Redis), scalability (sharding, CDN), and trade-offs.",
            "difficulty": "hard",
        },
        {
            "category": "System Design",
            "question": "How would you design a notification system that handles millions of events per second?",
            "hint_answer": "Message queue (Kafka/SQS), event-driven architecture, fan-out patterns, idempotency, retry logic, and observability.",
            "difficulty": "hard",
        },
        {
            "category": "Problem-Solving",
            "question": "Explain your approach to debugging a production issue where logs show intermittent 500 errors.",
            "hint_answer": "Systematic approach: reproduce → gather signals (logs, metrics, traces) → isolate variables → hypothesis → fix → verify → post-mortem.",
            "difficulty": "medium",
        },
        {
            "category": "Concepts",
            "question": "What are the trade-offs between SQL and NoSQL databases and when would you choose one over the other?",
            "hint_answer": "SQL: ACID, structured data, complex queries. NoSQL: flexibility, horizontal scale, eventual consistency. Choose based on data model and access patterns.",
            "difficulty": "medium",
        },
        {
            "category": "Concepts",
            "question": "Explain the difference between concurrency and parallelism and give a practical example.",
            "hint_answer": "Concurrency: managing multiple tasks in overlapping time periods. Parallelism: executing multiple tasks simultaneously. Example: Node.js (concurrent) vs multi-threaded (parallel).",
            "difficulty": "medium",
        },
        {
            "category": "Scenario",
            "question": "Your team's API response time has increased from 50ms to 500ms over the past week. How do you investigate?",
            "hint_answer": "Check: recent deployments, database query performance (slow query logs), external API calls, memory/CPU spikes, N+1 queries, cache invalidation.",
            "difficulty": "hard",
        },
    ]

    # Add skill-specific questions
    skill_questions_map: dict[str, dict] = {
        "python": {
            "category": "Language",
            "question": "Explain Python's GIL and how it impacts multi-threaded applications. How do you work around it?",
            "hint_answer": "GIL prevents true thread parallelism. Work around with multiprocessing, asyncio (for I/O-bound), or Cython. Show you understand when it matters.",
            "difficulty": "medium",
        },
        "react": {
            "category": "Framework",
            "question": "Explain React's reconciliation algorithm and how it determines what to re-render.",
            "hint_answer": "Diffing algorithm compares virtual DOM trees. Key prop helps track list items. useMemo/useCallback prevent unnecessary renders.",
            "difficulty": "medium",
        },
        "typescript": {
            "category": "Language",
            "question": "What are TypeScript's utility types and give examples of when you'd use Partial, Required, and Pick?",
            "hint_answer": "Partial makes all props optional. Required makes all required. Pick extracts a subset. Use for API response shaping, form states, and DTO patterns.",
            "difficulty": "medium",
        },
        "postgresql": {
            "category": "Database",
            "question": "How do you optimize a slow PostgreSQL query? Walk through your diagnostic process.",
            "hint_answer": "EXPLAIN ANALYZE → check sequential scans → add indexes → optimize JOINs → consider partitioning or materialized views for complex aggregations.",
            "difficulty": "hard",
        },
        "aws": {
            "category": "Cloud",
            "question": "Describe how you would architect a highly available, auto-scaling web application on AWS.",
            "hint_answer": "ALB → ECS/EKS/EC2 auto-scaling → RDS Multi-AZ → ElastiCache → S3 + CloudFront → Route 53 failover → CloudWatch monitoring.",
            "difficulty": "hard",
        },
        "docker": {
            "category": "DevOps",
            "question": "What are the differences between a Docker image, container, and volume? How do you minimize image size?",
            "hint_answer": "Image = template; Container = running instance; Volume = persistent storage. Minimize size via multi-stage builds, alpine base, .dockerignore.",
            "difficulty": "medium",
        },
        "kubernetes": {
            "category": "DevOps",
            "question": "Explain the difference between a Deployment and a StatefulSet in Kubernetes.",
            "hint_answer": "Deployments: stateless, any pod is interchangeable. StatefulSets: stable network identity + persistent storage, for databases and queues.",
            "difficulty": "hard",
        },
        "graphql": {
            "category": "API",
            "question": "What are the N+1 query problem in GraphQL and how do you solve it?",
            "hint_answer": "N+1 occurs when resolvers make individual DB queries per item. Solution: DataLoader (batching + caching), persisted queries.",
            "difficulty": "hard",
        },
        "redis": {
            "category": "Caching",
            "question": "Describe Redis data structures and when you would use each one in a real application.",
            "hint_answer": "Strings (counters/cache), Lists (queues), Sets (unique members), Sorted Sets (leaderboards), Hashes (objects), Streams (event logs).",
            "difficulty": "medium",
        },
        "machine learning": {
            "category": "ML",
            "question": "Explain the bias-variance trade-off and how you would address overfitting in a model.",
            "hint_answer": "High bias = underfitting (simple model). High variance = overfitting (too complex). Address via regularization (L1/L2), cross-validation, dropout, more data.",
            "difficulty": "hard",
        },
    }

    for skill in skills:
        skill_lower = skill.lower()
        for key, q in skill_questions_map.items():
            if key in skill_lower and q not in questions:
                questions.append(q)
                break

    # Supplement with generic if not enough
    questions.extend(generic)

    return questions[:14]  # Cap at 14 questions
