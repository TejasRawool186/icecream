# ICECREAM — Reference Repository Research
**Phase 0 Findings**  
**Date:** 2026-12-08  
**Purpose:** Document patterns, limitations, and implementation decisions from CheeseCake, RAGFlow, and Firecrawl.

---

## Overview

Three reference repositories were cloned and analyzed to inform ICECREAM's architecture:

| Repository | Purpose | License | Use in ICECREAM |
|---|---|---|---|
| **CheeseCake** | Product and learning-experience reference | Unspecified (assumed proprietary) | Conceptual patterns only; do not copy source |
| **RAGFlow** | Document intelligence and retrieval reference | Apache License 2.0 | Conceptual patterns; independent lightweight implementation |
| **Firecrawl** | Website extraction reference | AGPL-3.0 | Conceptual patterns only; independent implementation required |

---

## 1. CheeseCake Analysis

**Repository:** `D:\Icecream\references\CheeseCake`

### Architecture

CheeseCake is a **three-tier application**:
- **Frontend:** React (Vite) + TypeScript + Tailwind CSS + shadcn/ui
- **Server:** Node.js Express + Prisma ORM + PostgreSQL
- **RAG service:** Python FastAPI + LangChain + OpenAI + FAISS

### Key Findings

#### 1.1 Document and Website Processing

**File:** `rag/main.py`

**What it does:**
- Accepts PDF uploads or website URLs
- Downloads S3-hosted PDFs using presigned URLs or boto3
- Extracts text using PyPDFLoader and WebBaseLoader
- Chunks documents using `RecursiveCharacterTextSplitter` (1000 chars, 200 overlap)
- Embeds chunks using OpenAI embeddings
- Stores embeddings in FAISS vector store

**Limitations:**
- **No layout preservation:** Text extraction does not preserve sections, headings, or tables
- **No page metadata:** Page numbers are not retained
- **No chunking quality control:** No validation of chunk boundaries or parent-child relationships
- **External LLM dependency:** Requires OpenAI API for embeddings and question generation
- **No document inspection UI:** No way to verify extraction quality before quiz generation

**What ICECREAM should improve:**
- Preserve document structure (headings, sections, page numbers)
- Track source references at chunk level
- Validate extraction completeness
- Support table extraction
- Allow extraction review before quiz generation
- Support local/lightweight embedding models for MVP (or defer vector search to post-MVP)

#### 1.2 Quiz Generation

**Question types supported:**
1. Multiple Choice (MCQ)
2. True/False
3. Fill in the Blanks
4. Ranking (order steps)

**Question generation approach:**
- Uses GPT-4 with structured JSON prompts
- Each question includes a "learning_context" (2-3 sentence concept explanation)
- Questions are generated from sampled FAISS chunks (k=3)
- JSON parsing with error handling and fallback responses

**Limitations:**
- **Only 4 activity types** (SRS requires 8: MCQ, True/False, Fill-Blank, Single Word, Short Answer, Yes/No, Odd One Out, Guess the Answer)
- **No source reference tracking:** Questions do not cite original source page/document
- **No duplicate detection:** Same question can be generated multiple times
- **No validation:** No check for answer correctness, ambiguous questions, or insufficient evidence
- **External LLM required:** Cannot generate questions without OpenAI API
- **No difficulty classification:** All questions treated equally

**What ICECREAM should add:**
- 4 additional activity types
- Source reference on every question
- Duplicate detection
- Question quality validation
- Support for template-based generation (MVP fallback when LLM unavailable)
- Difficulty assignment
- Evidence-grounded generation (only generate questions when source supports them)

#### 1.3 Data Model

**File:** `server/prisma/schema.prisma`

```prisma
model User {
  id       String   @id @default(uuid())
  email    String   @unique
  password String
  role     Role     @default(USER)
  orgId    String
  score    Int?
  courses  String[]  // ⚠️ Array of course IDs, not relational
}

model Organization {
  id       String @id @default(uuid())
  org_name String
}

model Course {
  id     String @id @default(uuid())
  name   String
  s3_uri String?
  json   Json?    // ⚠️ Entire quiz JSON stored as blob
}
```

**Limitations:**
- **No relational quiz/question storage:** Entire quiz JSON is stored as a single blob in `Course.json`
- **No question reuse:** Questions cannot be reused across courses
- **No progress tracking:** No `learning_sessions`, `learning_responses`, or completion records
- **No organization membership table:** `orgId` is a string field, not a foreign key relation
- **No project concept:** Courses are not grouped by projects
- **No source metadata:** No table for uploaded documents, extraction status, or source references

**What ICECREAM must add:**
- Relational tables: `sources`, `extracted_documents`, `knowledge_chunks`, `quizzes`, `questions`, `learning_sessions`, `learning_responses`
- Foreign key relationships and proper data normalization
- Source reference tracking
- Progress and analytics tables
- Organization and project membership tables

#### 1.4 Frontend Components

**Directory:** `frontend/src/components`

**Notable components:**
- `MultipleChoiceQuestion.tsx`
- `FillInTheBlankQuestion.tsx`
- `ArrangeInOrder.tsx` (the "ranking" question type)
- `Leaderboard.tsx`
- `PathwayLearning.tsx`
- `QuizGame.tsx`
- `ReviewBased.tsx`
- `Cheesie.tsx` (mascot character)

**Findings:**
- Uses shadcn/ui primitives (button, card, dialog, etc.)
- Animated components using `blur-fade`, `bento-grid`, `animated-beam`, `animated-list`
- Quiz state managed locally (no Zustand/Redux evident in structure)
- No visible learning journey roadmap UI
- Leaderboard present but gamification is basic

**What ICECREAM should adopt:**
- shadcn/ui component library
- Framer Motion for animations
- Modular quiz component structure

**What ICECREAM should improve:**
- Add 4 missing quiz activity types
- Build structured onboarding journey UI (winter roadmap)
- More sophisticated gamification (XP, badges, streaks)
- Add exploration modules (Architecture, Codebase, Team Discovery)

#### 1.5 Backend API

**Files:** `server/routes/courses.js`, `server/server.js`

**Endpoints:**
- `GET /course` — list courses
- `POST /course/get-presigned-url` — upload PDF or submit website URL
- `POST /course/create/pathway` — trigger quiz generation from S3 PDF

**Upload workflow:**
1. Frontend requests presigned S3 URL from Express server
2. Frontend uploads file directly to S3
3. Frontend calls `/create/pathway` with course ID
4. Express calls Python RAG service at `http://localhost:8000/process/s3`
5. RAG service downloads from S3, generates questions, returns JSON
6. Express stores JSON blob in `Course.json` column

**Limitations:**
- **No extraction status tracking:** User cannot see processing progress
- **No retry mechanism:** Failed extraction must be manually retried
- **No source metadata storage:** Original filename, upload timestamp, file size not stored
- **Synchronous processing:** Long document processing blocks API response
- **No authentication on RAG service:** Python service has no auth checks

**What ICECREAM must add:**
- Async processing with status tracking
- Progress indicators
- Extraction failure reporting and retry
- Source metadata table
- Background job queue for heavy processing (future)
- Authentication between backend and processing services

---

## 2. RAGFlow Analysis

**Repository:** `D:\Icecream\references\ragflow`

### Architecture

RAGFlow is a **production-grade document intelligence platform** written in **Go and Python**.

**Components:**
- `internal/deepdoc/parser/` — Document parsers (PDF, Office, images)
- `internal/ingestion/component/` — Extraction, chunking, embedding pipeline
- `web/` — Frontend (React)
- `sdk/python/` — Python SDK

### Key Findings

#### 2.1 Document Parsing

**Directories:**
- `internal/deepdoc/parser/pdf/` — PDF parsing with layout analysis
- `internal/deepdoc/parser/office/` — DOCX, XLSX, PPTX parsing
- `internal/deepdoc/parser/image/` — OCR and image extraction

**Notable features:**
- **Layout-aware PDF parsing:** Preserves headings, sections, tables, figures
- **Table extraction:** Dedicated table recognition and structure extraction
- **OCR integration:** Handles scanned PDFs and image-based documents
- **Page metadata:** Tracks page numbers, bounding boxes, visual hierarchy
- **Chunking strategies:** Template-based chunking, section-aware splitting
- **Parent-child relationships:** Maintains document structure in chunks

**What ICECREAM should study:**
- Section and heading preservation approach
- Table extraction workflow
- Page number and source reference tracking
- Chunking quality validation

**What ICECREAM should NOT do:**
- Do not deploy the entire RAGFlow Go/Python stack
- Do not bring its infrastructure dependencies (Elasticsearch, Minio, Redis, etc.)
- Do not use its frontend or API layer

**Lightweight alternatives for ICECREAM:**
- **PDF parsing:** `pypdf` (basic), `pdfplumber` (better layout), or `pymupdf` (best quality)
- **DOCX parsing:** `python-docx`
- **Table extraction:** `pdfplumber` or `camelot-py`
- **OCR (optional):** `pytesseract` (only when needed, not persistent worker)
- **Chunking:** Implement recursive chunking with section-boundary awareness

#### 2.2 Retrieval and Ranking

**Notable files:**
- `internal/ingestion/component/embed_chunk.go`
- `internal/ingestion/component/tokenizer.go`

**Features:**
- Hybrid retrieval (keyword + semantic)
- BM25 keyword ranking
- Vector similarity search
- Reranking and fusion strategies
- Source citation and evidence tracking

**What ICECREAM should adopt:**
- Hybrid retrieval (FTS5 BM25 + optional vector search)
- Reciprocal Rank Fusion for combining rankings
- Source citation at passage level

#### 2.3 Quality Control

RAGFlow includes:
- Extraction inspection UI
- Chunk preview and editing
- Parsing quality metrics
- Document processing status tracking

**What ICECREAM must implement:**
- Extraction status UI
- Chunk preview (review extracted text before quiz generation)
- Error reporting for failed extractions

---

## 3. Firecrawl Analysis

**Repository:** `D:\Icecream\references\firecrawl`

### Architecture

Firecrawl is a **cloud website extraction platform** with:
- **Core API:** TypeScript (apps/api/src)
- **Local implementation:** Rust (apps/local/src)
- **SDKs:** Python, JS, Go, Ruby, PHP, Java, .NET, Elixir

### Key Findings

#### 3.1 Crawling Workflow

**Files:**
- `apps/api/src/lib/robots-txt.ts` — robots.txt handling
- `apps/api/src/scraper/crawler/sitemap.ts` — sitemap discovery
- `apps/api/src/lib/crawl-scope.ts` — URL scoping and canonicalization

**Crawl stages:**
1. Fetch robots.txt and validate URL
2. Check sitemap.xml for structured URL list
3. BFS crawl from seed URL
4. Canonicalize and deduplicate discovered URLs
5. Respect crawl limits and delays
6. Extract content from each page
7. Convert HTML to Markdown

**What ICECREAM should study:**
- robots.txt parsing and respect
- Sitemap-based URL discovery
- URL canonicalization to avoid duplicates
- Breadth-first crawl strategy
- Crawl depth and page limits

**What ICECREAM should NOT do:**
- Do not integrate Firecrawl as a runtime dependency
- Do not use Firecrawl Cloud API
- Do not copy AGPL-licensed code without attribution

**Lightweight alternatives for ICECREAM:**
- **HTTP client:** `httpx` (async support, connection pooling)
- **HTML parsing:** `BeautifulSoup` or `selectolax` (faster)
- **Markdown conversion:** `trafilatura` or `readability-lxml`
- **robots.txt:** `urllib.robotparser` (stdlib)
- **Sitemap parsing:** `lxml` or `xmltodict`
- **JS rendering (optional):** `playwright` for JS-heavy sites, not persistent worker

#### 3.2 Content Extraction

**Files:**
- `apps/api/src/scraper/scrapeURL/` — Scraping engines
- `apps/api/src/lib/html-to-markdown.ts` — HTML to Markdown conversion

**Features:**
- Multiple extraction engines (HTTP-only, Playwright)
- Main content extraction (strips nav, ads, footers)
- Markdown conversion with structure preservation
- Metadata extraction (title, description, author, date)

**What ICECREAM should adopt:**
- Main content extraction (not entire page HTML)
- Markdown output with structure preservation
- Metadata capture (title, URL, extraction timestamp)

#### 3.3 Security Considerations

**File:** `apps/api/src/lib/validateUrl.ts`

**Protections:**
- Block localhost and private network IP ranges (127.0.0.0/8, 10.0.0.0/8, 192.168.0.0/16, 172.16.0.0/12)
- Block cloud metadata endpoints (169.254.169.254)
- Validate resolved IP addresses
- Revalidate redirect targets
- Restrict protocols to HTTP/HTTPS
- Request timeouts
- Response size limits

**What ICECREAM MUST implement:**
- All SSRF protections listed above
- IP validation after DNS resolution
- Redirect validation
- Request/response size limits
- Timeout enforcement

---

## 4. Implementation Decisions for ICECREAM

### 4.1 Document Processing

**Adopt:**
- Section and heading preservation from RAGFlow concept
- Page number and source reference tracking from RAGFlow concept
- Table extraction where possible
- Lightweight Python libraries instead of full RAGFlow deployment

**Technologies:**
- **PDF:** `pdfplumber` (layout awareness) or `pymupdf` (quality)
- **DOCX:** `python-docx`
- **Markdown:** Direct parsing with `markdown-it-py` or `mistune`
- **TXT:** Plain `open().read()` with encoding detection
- **Tables:** `pdfplumber` or `camelot-py`

**Avoid:**
- Full RAGFlow Go stack
- Heavy OCR workers (defer to post-MVP or on-demand only)

### 4.2 Website Extraction

**Adopt:**
- Sitemap discovery and parsing from Firecrawl concept
- robots.txt respect from Firecrawl concept
- URL canonicalization and deduplication from Firecrawl concept
- SSRF protections from Firecrawl concept

**Technologies:**
- **HTTP client:** `httpx`
- **HTML parsing:** `BeautifulSoup` or `selectolax`
- **Markdown conversion:** `trafilatura` (best for article extraction)
- **robots.txt:** `urllib.robotparser`
- **Sitemap:** `lxml` or `xmltodict`
- **JS rendering (optional fallback):** `playwright` (do not run persistent browser workers)

**Avoid:**
- Firecrawl Cloud integration
- Persistent browser-rendering infrastructure on t3.micro
- Copying AGPL-licensed Firecrawl source code

### 4.3 Quiz Generation

**Adopt from CheeseCake:**
- LangChain prompt structure
- JSON-based question format
- Error handling and fallback responses

**Add for ICECREAM:**
- 4 additional activity types (Single Word, Short Answer, Yes/No, Odd One Out, Guess the Answer)
- Source reference on every question
- Duplicate detection
- Question validation (answer exists in source, no ambiguity)
- Template-based generation for MVP (defer LLM to post-MVP or optional external API)

**Initial MVP approach:**
- Use deterministic templates and sentence patterns for initial question generation
- Optionally integrate OpenAI/Anthropic API for richer questions (user provides API key)
- Avoid requiring large local LLMs on t3.micro

### 4.4 Data Architecture

**Adopt:**
- Relational schema (not JSON blobs)
- Proper foreign key relationships
- Source metadata table
- Progress tracking tables

**Key tables:**
- `users`, `organizations`, `organization_members`, `projects`, `project_members`
- `sources`, `extracted_documents`, `knowledge_chunks`
- `topics`, `knowledge_entities`, `knowledge_relationships`
- `quizzes`, `questions`, `learning_sessions`, `learning_responses`
- `onboarding_journeys`, `onboarding_progress`

**Storage:**
- **Metadata:** SQLite (initial MVP)
- **Full-text search:** SQLite FTS5
- **Vector search (optional):** Compact in-memory index or defer to post-MVP
- **Files:** Amazon S3
- **Database:** Amazon EBS-backed SQLite file

### 4.5 Deployment Architecture

**Frontend:**
- Next.js App Router
- Vercel deployment
- Direct S3 upload via presigned URLs

**Backend:**
- FastAPI (Python)
- Amazon EC2 t3.micro
- Nginx reverse proxy
- Uvicorn (single worker due to memory constraints)
- Background processing via async tasks (not separate worker in MVP)

**Storage:**
- Amazon S3 (private bucket)
- Amazon EBS (persistent SQLite database)
- CloudWatch logs

---

## 5. License Compliance

| Repository | License | ICECREAM Usage | Compliance Requirements |
|---|---|---|---|
| **CheeseCake** | Unspecified | Conceptual patterns only | Do not copy source code; implement independently |
| **RAGFlow** | Apache License 2.0 | Conceptual patterns only | If copying any code, preserve Apache License notice and attribution |
| **Firecrawl** | AGPL-3.0 | Conceptual patterns only | Do not copy source code; AGPL requires open-source distribution of derivative works |

**Compliance strategy:**
- Do not copy source code from any repository
- Study patterns, workflows, and architectural decisions only
- Implement all ICECREAM features independently using equivalent open-source libraries
- Document inspiration sources in comments where appropriate

---

## 6. Next Steps

**Phase 0 complete.** Reference repositories cloned and analyzed.

**Proceed to Phase 1:**
1. Initialize Next.js frontend project with winter design system
2. Set up FastAPI backend skeleton
3. Configure AWS infrastructure (S3, EC2, EBS)
4. Implement authentication and organization workspace
5. Set up database schema and migrations

**Reference repository usage going forward:**
- Keep repositories in `D:\Icecream\references/` for reference only
- Do not import or run their applications
- Consult when implementing similar features (document parsing, quiz generation, website crawling)
- Record useful implementation insights in this document as they arise

---

## 7. Key Takeaways

### What CheeseCake does well:
- Clean three-tier architecture separation
- LangChain-based question generation workflow
- Modular quiz component design
- Gamification elements (leaderboard, scoring)

### What CheeseCake lacks (and ICECREAM must add):
- 4 missing quiz activity types
- Source reference tracking
- Question validation and duplicate detection
- Relational data model
- Extraction quality control
- Progress and analytics tracking
- Organization/project structure
- Technical exploration features (architecture, codebase, API explorers)

### What RAGFlow teaches:
- Document structure preservation is critical for quality
- Layout-aware parsing improves chunking quality
- Table extraction requires specialized handling
- Hybrid retrieval (keyword + semantic) is more robust than vector-only
- Extraction inspection UI prevents bad quiz generation

### What Firecrawl teaches:
- Website crawling requires robots.txt respect and SSRF protection
- Sitemap discovery significantly improves URL coverage
- URL canonicalization prevents duplicate page processing
- Main content extraction (not full HTML) improves signal quality
- Lightweight libraries can replace heavy infrastructure

### What ICECREAM must prioritize:
1. **Source reference integrity:** Every question must cite its source
2. **Extraction quality:** Users must be able to review extracted content before quiz generation
3. **8 activity types:** All must be implemented with distinct UX patterns
4. **Evidence-only generation:** Never fabricate questions without source support
5. **t3.micro constraints:** Sequential processing, lightweight libraries, no persistent heavy workers
6. **Security:** SSRF protections, authentication, role-based access control
7. **Winter UX:** Polished, fun, game-like interface without compromising developer professionalism
