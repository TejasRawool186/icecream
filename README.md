# 🍦 ICECREAM

**Get the scoop on your new project.**

ICECREAM is an interactive knowledge extraction and onboarding platform. It transforms documents, websites, and repositories into structured knowledge, then uses that knowledge to generate interactive learning experiences.

---

## What it does

**Explore Mode:** Understand an organization, its teams, products, projects, architecture, codebase, and APIs.

**Learn Mode:** Complete quizzes, receive source-grounded explanations, track progress, and follow a personalized onboarding journey.

---

## Repository layout

```
icecream/
├── frontend/          # Next.js application (Vercel)
├── backend/           # FastAPI application (AWS EC2)
├── references/        # Reference repos (CheeseCake, RAGFlow, Firecrawl) — read-only
├── docs/              # Architecture decisions and documentation
├── REFERENCE_RESEARCH.md  # Phase 0 research findings
└── README.md
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | FastAPI, Python, SQLite, SQLite FTS5 |
| Storage | Amazon S3, Amazon EBS |
| Infrastructure | AWS EC2 t3.micro, Nginx, Vercel |

## Development phases

| Phase | Description |
|---|---|
| 0 | Reference research and planning ✅ |
| 1 | Application foundation |
| 2 | Knowledge ingestion |
| 3 | Knowledge organization |
| 4 | Quiz generation engine |
| 5 | Interactive learning studio |
| 6 | Exploration modules |
| 7 | Onboarding and gamification |
| 8 | Testing and deployment |

## Hackathon

Built for **Winter Hacks 2026**.
