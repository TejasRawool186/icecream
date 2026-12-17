# ICECREAM
## Software Requirements Specification (SRS)

**Product:** ICECREAM  
**Tagline:** Get the scoop on your new project.  
**Version:** 1.0  
**Document Type:** Software Requirements Specification  
**Target:** Winter Hacks 2026 – Hackathon MVP  
**Frontend Hosting:** Vercel  
**Backend and Infrastructure:** Amazon Web Services (AWS)

---

# 1. Introduction

## 1.1 Purpose

ICECREAM is an interactive knowledge extraction and onboarding platform designed to help new employees, software developers, and team members understand unfamiliar organizations, products, and software projects.

When someone joins a new organization or starts working on an existing software project, they often need to understand large amounts of scattered information, including documentation, technical specifications, websites, repositories, APIs, team responsibilities, and system architecture.

Traditional onboarding depends heavily on manually reading documentation, exploring source code, and asking existing team members for explanations.

ICECREAM addresses this problem by transforming existing organizational and technical information into a structured, interactive learning experience.

Users can upload documents, provide website URLs, or connect GitHub repositories. The platform extracts and organizes the available information, discovers important concepts and relationships, and generates interactive learning activities based on the extracted knowledge.

The platform also provides organization discovery, project exploration, architecture visualization, codebase exploration, knowledge search, and personalized onboarding journeys.

## 1.2 Product Vision

Make every new project easier to understand.

ICECREAM should transform project knowledge into something employees can explore, interact with, learn from, and eventually use to contribute confidently.

## 1.3 Primary Objectives

1. Simplify employee and developer onboarding.
2. Automatically extract meaningful information from documents, websites, and repositories.
3. Convert extracted information into structured knowledge.
4. Automatically generate source-grounded quizzes and interactive learning sessions.
5. Help users understand organizations, teams, products, projects, and technical architecture.
6. Provide searchable and traceable project knowledge.
7. Track learning progress and identify knowledge gaps.
8. Reduce dependency on repetitive manual explanations from existing employees.

## 1.4 Target Users

### New Employees
People joining an organization who need to understand its business, products, teams, processes, and responsibilities.

### Software Developers
Developers joining an existing codebase who need to understand the architecture, technology stack, modules, APIs, and development workflow.

### Team Leads
People responsible for helping new members understand project responsibilities and technical workflows.

### Organization Administrators
People responsible for uploading organizational information, connecting repositories, managing learning content, and monitoring onboarding progress.

---

# 2. Product Scope

## 2.1 Core Product Concept

ICECREAM has two interconnected experiences:

**Explore Mode:** Discover and understand the organization, teams, products, projects, architecture, codebase, and documentation.

**Learn Mode:** Learn from extracted information using quizzes, interactive sessions, explanations, assessments, and progress tracking.

Both experiences must use the same underlying knowledge base.

For example, a developer exploring the authentication module should be able to immediately start a learning session about authentication. If the developer answers incorrectly, ICECREAM should direct them to the relevant explanation and source material.

## 2.2 Main Product Workflow

1. User creates or joins an organization workspace.
2. User creates a project or selects an existing project.
3. User uploads documents, provides website URLs, or connects GitHub.
4. ICECREAM extracts and processes the available information.
5. The system identifies topics, entities, technical concepts, and relationships.
6. Extracted information is organized into a structured knowledge base.
7. ICECREAM identifies available organization, product, project, and architecture information.
8. The system generates quizzes and interactive learning activities.
9. Users explore the knowledge base and participate in learning sessions.
10. The platform evaluates responses and records learning progress.
11. Users follow a personalized onboarding journey.

---

# 3. Reference Repositories and Initial Research

Before implementing ICECREAM, the development team MUST clone and study the following three repositories.

These repositories are reference implementations, not three complete applications that should be merged into ICECREAM.

## 3.1 Repository 1: CheeseCake

**Repository:** https://github.com/Manas-Nanivadekar/CheeseCake

**Purpose:** Product and learning-experience reference.

The CheeseCake project describes a system that transforms existing knowledge, documents, notes, and product websites into structured learning journeys.

Its documented capabilities include:
- Automatic course creation.
- Structured learning lessons.
- Document and product-site-based learning.
- Quiz generation.
- Gamification.
- Collaboration and leaderboards.

### What ICECREAM should study

1. How source information becomes structured learning content.
2. How courses and modules are represented.
3. How quiz experiences are organized.
4. How gamification can encourage learning.
5. How collaboration and leaderboards can be incorporated.

### What should be improved

ICECREAM must extend beyond a basic document-to-course workflow.

It should provide:
- Eight different quiz activity types.
- Evidence-backed questions and explanations.
- Source references for every question.
- Organization and team discovery.
- Project and architecture exploration.
- Developer-specific learning journeys.
- Knowledge search and codebase understanding.

### Important implementation note

The repository contains separate `frontend`, `server`, and `rag` directories. Study the actual implementation before deciding which components or patterns to reuse.

The repository metadata does not identify a root project license. Do not copy or redistribute its source code until the licensing position has been verified or permission has been obtained.

## 3.2 Repository 2: RAGFlow

**Repository:** https://github.com/infiniflow/ragflow

**Purpose:** Document intelligence, extraction, and retrieval reference.

RAGFlow provides an advanced reference for processing complex documents and building knowledge retrieval systems.

Its documented capabilities include:
- Deep document understanding.
- Template-based chunking.
- Knowledge extraction.
- Retrieval and ranking.
- Document-level knowledge organization.
- Source-grounded retrieval.
- Website content ingestion.

### What ICECREAM should study

1. Document parsing and extraction workflows.
2. Handling complex PDF layouts.
3. Heading and section preservation.
4. Table extraction and organization.
5. Parent-child chunk relationships.
6. Hybrid retrieval.
7. Evidence and source references.
8. Extraction inspection and quality management.

### What should be implemented independently

ICECREAM should adopt appropriate concepts and implement a lightweight architecture suitable for its AWS infrastructure.

Do not deploy the entire RAGFlow stack.

Avoid bringing its full infrastructure requirements, containers, databases, search engines, and model-serving components into the initial MVP.

RAGFlow's repository is licensed under Apache License 2.0. Preserve required license and attribution notices when reusing any code, and review individual dependencies and assets separately.

## 3.3 Repository 3: Firecrawl

**Repository:** https://github.com/firecrawl/firecrawl

**Purpose:** Website extraction and crawling reference.

Firecrawl provides reference implementations for turning website content into structured information.

Its documented capabilities include:
- Single-page scraping.
- Website crawling.
- URL discovery and mapping.
- Sitemap-based discovery.
- Batch scraping.
- Clean Markdown extraction.
- Local scraping through Firecrawl Local.
- JavaScript-rendered page handling.

### What ICECREAM should study

1. Website URL discovery.
2. Sitemap processing.
3. Breadth-first crawling.
4. URL canonicalization and deduplication.
5. Crawl limits and concurrency.
6. Markdown conversion.
7. Website metadata preservation.
8. JavaScript-heavy website handling.

### Implementation restriction

Firecrawl is a research reference only.

ICECREAM must not integrate Firecrawl as a runtime dependency or depend on Firecrawl Cloud.

Implement the required website extraction workflow independently using lightweight libraries such as:

- HTTPX
- BeautifulSoup
- Trafilatura
- urllib.robotparser
- readability-lxml

Playwright may be considered as an optional fallback for JavaScript-heavy websites, but should not run continuously on the constrained EC2 instance.

The Firecrawl repository's core is licensed under AGPL-3.0, with some components and SDKs under separate licenses. Study the relevant license files before copying any implementation. Prefer independently implemented equivalents for ICECREAM.

## 3.4 Repository Cloning Instructions

Clone the repositories into a dedicated reference directory. Do not merge their code into the ICECREAM source tree.

Example Windows PowerShell commands:

```powershell
# Create the reference workspace
New-Item -ItemType Directory -Force D:\ICECREAM\references

Set-Location D:\ICECREAM\references

# 1. Product and learning reference
git clone --depth 1 `
  https://github.com/Manas-Nanivadekar/CheeseCake.git

# 2. Document intelligence reference
git clone --depth 1 `
  https://github.com/infiniflow/ragflow.git

# 3. Website extraction reference
git clone --depth 1 `
  https://github.com/firecrawl/firecrawl.git
```

### Required repository study order

**Step 1 – CheeseCake**
- Inspect the frontend.
- Inspect the Node.js server.
- Inspect the Python RAG service.
- Understand the course and quiz generation workflow.
- Identify reusable design patterns and existing limitations.

**Step 2 – RAGFlow**
- Inspect document parsers.
- Study chunking and metadata handling.
- Understand retrieval and source tracking.
- Study document processing quality controls.
- Identify lightweight ideas suitable for ICECREAM.

**Step 3 – Firecrawl**
- Inspect Firecrawl Local.
- Study crawl and map workflows.
- Understand URL discovery and content conversion.
- Identify how to reproduce essential functionality without integrating Firecrawl.

### Repository rules

- Keep all three repositories in `references/`.
- Do not copy their entire applications.
- Do not run full RAGFlow or Firecrawl server deployments as part of ICECREAM.
- Do not copy code before checking its applicable license.
- Record useful patterns, limitations, and implementation decisions in `REFERENCE_RESEARCH.md`.
- Build ICECREAM as an independent application.

---

# 4. System Architecture

## 4.1 High-Level Architecture

### Frontend

- Framework: Next.js.
- Language: TypeScript.
- UI: React.
- Deployment: Vercel.
- Responsibility: User interface, workspace navigation, document upload experience, project exploration, interactive learning, and progress visualization.

### Backend

- Framework: FastAPI.
- Language: Python.
- Deployment: Amazon EC2 t3.micro.
- Reverse proxy: Nginx.
- Responsibility: Authentication, source ingestion, extraction, knowledge processing, indexing, quiz generation, quiz evaluation, and API operations.

### Storage

- Amazon S3: Original documents, uploaded files, and source snapshots.
- Amazon EBS: Persistent backend storage, SQLite database, search indexes, and temporary processing files.
- SQLite: Initial relational metadata storage.
- SQLite FTS5: Full-text retrieval.
- Optional compact vector index: Semantic retrieval when resource benchmarking permits.

### Monitoring

- Amazon CloudWatch: Backend logs and infrastructure monitoring.
- AWS Budgets: Spending notifications.

## 4.2 Deployment Architecture

Vercel hosts the frontend. AWS hosts the backend and data infrastructure.

The frontend communicates with FastAPI through HTTPS REST APIs.

The browser uploads files directly to a private S3 bucket using presigned URLs.

The backend retrieves and processes those files, builds knowledge records, and stores their metadata and indexes.

The frontend retrieves the generated learning content and displays it to users.

## 4.3 Resource Constraints

The selected EC2 instance is t3.micro:

- 2 vCPUs.
- 1 GiB RAM.

The initial implementation must therefore:

- Use one FastAPI worker.
- Limit concurrent ingestion jobs.
- Process large documents sequentially.
- Avoid full RAGFlow deployment.
- Avoid Qdrant, Elasticsearch, and OpenSearch in the MVP.
- Avoid large local language models.
- Avoid persistent browser-rendering workers.
- Monitor memory and CPU usage.
- Use lightweight parsers and compact indexes.

If ingestion becomes resource-intensive, move heavy processing to a separate worker architecture in a future release.

---

# 5. Functional Requirements

## FR-01: Authentication and Organization Workspaces

The platform must support secure user authentication and organization workspaces.

Requirements:
- User registration.
- Login and logout.
- Protected routes.
- Organization creation.
- Organization invitations.
- Organization membership.
- Role-based permissions.
- Project membership.
- Workspace switching.

Initial roles:

**Organization Admin**
- Manage organization information.
- Add and remove members.
- Manage projects and sources.
- Manage onboarding content.
- View organization analytics.

**Project Admin**
- Manage project sources.
- Review extracted information.
- Generate and manage learning sessions.
- Manage project-specific members.

**Learner**
- Explore assigned projects.
- Access knowledge sources.
- Participate in quizzes.
- Track personal progress.

## FR-02: Document and Source Ingestion

The platform must provide a centralized knowledge-source management interface.

Supported inputs:

| Source | Required processing |
|---|---|
| PDF | Text, sections, tables, page metadata |
| DOCX | Paragraphs, headings, tables |
| Markdown | Headings, lists, code blocks |
| TXT | Text extraction |
| Website URL | Page extraction and optional crawling |
| GitHub repository | Repository files and structure |
| API documentation | Endpoints, methods, parameters and descriptions |

Requirements:
- Drag-and-drop upload.
- Multiple-file upload.
- File validation.
- Upload progress.
- Source status.
- Extraction status.
- Error reporting.
- Retry support.
- Source removal.
- Source reprocessing.
- Source version tracking.

Each source must have a stable identifier and belong to an organization and project.

## FR-03: Document Extraction Engine

The extraction engine must convert uploaded sources into structured information.

Processing stages:

1. File identification.
2. File validation.
3. Content extraction.
4. Layout and section detection.
5. Table and code extraction.
6. Metadata collection.
7. Content normalization.
8. Duplicate detection.
9. Topic and entity identification.
10. Knowledge record creation.
11. Source reference preservation.

Each extracted knowledge record should retain:
- Source ID.
- Original filename or URL.
- Page number when available.
- Section heading.
- File or repository path.
- Content type.
- Extracted text.
- Extraction timestamp.
- Processing status.
- Confidence or quality information where available.

The extraction system must not silently discard pages or sections.

It should report unsupported formats, unreadable files, extraction failures, and incomplete extraction.

## FR-04: Website Extraction and Crawling

The website extraction system must support single-page URL ingestion and controlled multi-page crawling.

Requirements:
- Accept valid HTTP and HTTPS URLs.
- Discover sitemap URLs where available.
- Discover internal links.
- Respect robots.txt directives.
- Restrict crawling to configured domains and paths.
- Canonicalize URLs.
- Remove duplicate pages.
- Apply maximum page limits.
- Apply crawl delays and concurrency limits.
- Extract main page content.
- Preserve page titles and headings.
- Convert content into structured Markdown or equivalent text.
- Store original page URLs.
- Record crawl failures.

### Website security

The crawler must:
- Block localhost and private network addresses.
- Block cloud metadata endpoints.
- Validate resolved IP addresses.
- Revalidate redirect destinations.
- Restrict protocols.
- Enforce request timeouts.
- Limit response sizes.
- Avoid unrestricted downloads.
- Prevent SSRF attacks.

JavaScript rendering is optional and must not be required for ordinary static pages.

## FR-05: GitHub Repository Ingestion

Users must be able to connect a GitHub repository.

Requirements:
- Support public repository URLs initially.
- Validate repository ownership and URL.
- Retrieve repository metadata.
- Retrieve README files.
- Retrieve supported source files.
- Retrieve dependency manifests.
- Retrieve configuration files.
- Build a directory tree.
- Identify technology stack.
- Identify entry points.
- Extract API route definitions where possible.
- Preserve repository paths and commit identifiers.

Private repository support may be introduced using securely scoped GitHub authorization.

The system must respect GitHub rate limits and file-size restrictions.

## FR-06: Knowledge Organization

The system must organize extracted information into structured categories.

### Organization knowledge
- Company profile.
- Mission and vision.
- Departments.
- Teams.
- Roles.
- Responsibilities.
- Contacts.
- Internal processes.

### Product knowledge
- Product overview.
- Features.
- User types.
- Business objectives.
- Product workflows.
- Requirements.

### Project knowledge
- Project purpose.
- Modules.
- Technology stack.
- Technical requirements.
- Dependencies.
- Integrations.
- Development workflow.

### Technical knowledge
- Architecture components.
- APIs.
- Database technologies.
- Services.
- Libraries.
- Configuration.
- Code relationships.

The platform must distinguish documented facts from inferred relationships and missing information.

If a source does not provide a team member, role, API, or architecture component, the system must not invent it.

## FR-07: Automatic Quiz Generation

This is the primary differentiating feature of ICECREAM.

After document processing, users should be able to generate interactive learning activities from all extracted information or selected topics.

### Quiz generation requirements

The system must:
- Identify suitable topics.
- Identify important facts and concepts.
- Generate questions using extracted content.
- Generate answers.
- Generate explanations.
- Generate answer options where applicable.
- Preserve the source reference for every question.
- Support multiple activity types.
- Support difficulty levels.
- Support question-count configuration.
- Avoid duplicate questions.
- Validate answer consistency.
- Exclude questions that cannot be supported by sufficient evidence.

### Supported activity types

**1. Multiple Choice Quiz**

Select the correct answer from multiple options.

Example:
Which database is used by the application?

- MongoDB
- PostgreSQL
- MySQL
- SQLite

Requirements:
- One or more answer options.
- Clearly defined correct answer.
- Plausible but non-misleading distractors.
- Explanation.
- Source reference.

**2. True or False**

Decide whether a statement is correct.

Example:
The backend service is implemented using FastAPI.

Requirements:
- True and false answer options.
- Clear statement.
- Explanation.
- Source reference.

False statements must be created by safely modifying a documented fact, not by inventing unrelated claims.

**3. Fill in the Blanks**

Complete a sentence using missing words.

Example:
The frontend is built using ______.

Requirements:
- Sentence with one or more blanks.
- Expected answer.
- Accepted alternative answers where applicable.
- Explanation.
- Source reference.

**4. Single Word Answer**

Answer using one word or a short technical term.

Example:
Which framework powers the backend?

Requirements:
- Short expected answer.
- Alternative accepted terminology.
- Case-insensitive matching where appropriate.
- Source reference.

**5. Short Answer**

Write a short response.

Example:
Explain the responsibility of the authentication module.

Requirements:
- Question description.
- Expected answer or evaluation rubric.
- Important concepts or keywords.
- Explanation.
- Source reference.

For the initial no-LLM MVP, short-answer grading should use a transparent rubric or keyword-based evaluation and clearly communicate its limitations. Semantic AI grading can be introduced later.

**6. Yes or No**

Answer a simple question.

Example:
Does the project provide a REST API?

Requirements:
- Yes and no options.
- Correct answer.
- Explanation.
- Source reference.

**7. Odd One Out**

Identify the item that does not belong.

Example:
React, Express, MongoDB, Figma.

Question generation must ensure that the selected item is genuinely outside the documented category or group.

Requirements:
- Multiple items.
- One defensible odd item.
- Explanation.
- Source reference.

**8. Guess the Answer**

Identify a concept using progressive hints.

Example:
Hint 1: I handle incoming HTTP requests.
Hint 2: I provide routes and connect application logic.
Hint 3: I am used in this project's backend.

What am I?

Requirements:
- Progressive clues.
- Expected answer.
- Hint-based scoring.
- Explanation.
- Source reference.

### Quiz configuration

Users must be able to configure:

| Setting | Supported values |
|---|---|
| Difficulty | Beginner, Intermediate, Advanced |
| Question count | 5, 10, 15, 20, Custom |
| Activity types | Any combination of the eight types |
| Topic | Entire project or selected topic |
| Learning mode | Practice, Assessment |
| Feedback | After each answer or at the end |
| Time limit | Untimed or timed |
| Question order | Sequential or randomized |

### Question quality validation

Every question must pass validation before publication.

Validation must check:
- Whether the answer exists in the source.
- Whether the question is understandable.
- Whether answer options are unambiguous.
- Whether there is one defensible correct answer.
- Whether the explanation matches the answer.
- Whether the source reference is valid.
- Whether the question duplicates an existing question.

If insufficient information exists, the system must generate fewer questions rather than fabricate content.

## FR-08: Interactive Learning Sessions

Users must be able to participate in generated learning sessions.

Requirements:
- Session introduction.
- Question navigation.
- Answer selection.
- Text response input.
- Hint support.
- Answer submission.
- Correct and incorrect feedback.
- Explanations.
- Source references.
- Score calculation.
- Progress tracking.
- Session completion.
- Session history.

### Learning feedback

After each answer, ICECREAM should display:
- The user's submitted answer.
- Correct or expected answer.
- Correctness status.
- Explanation.
- Relevant source.
- Option to review the topic.

Practice mode should encourage learning. Assessment mode should provide a final score and summary.

## FR-09: Course and Learning Module Generation

The system should organize project knowledge into structured learning modules.

Possible modules:
- Organization introduction.
- Product overview.
- Team responsibilities.
- Technical architecture.
- Technology stack.
- Project workflows.
- API understanding.
- Codebase exploration.
- Development environment setup.

Each module should contain:
- Title.
- Description.
- Learning objectives.
- Topics.
- Relevant knowledge records.
- Learning activities.
- Quiz sessions.
- Completion status.

## FR-10: Organization Discovery

ICECREAM must provide an organization overview generated from available source information.

Requirements:
- Organization profile.
- Mission and vision.
- Business domain.
- Products and services.
- Departments.
- Teams.
- Roles.
- Team responsibilities.
- Organization hierarchy.
- Internal workflows.

The interface must display missing or unverified information clearly.

## FR-11: Team Discovery

The platform should provide a structured team discovery interface.

Requirements:
- Team directory.
- Team descriptions.
- Team responsibilities.
- Members and roles.
- Project ownership.
- Team relationships.
- Related documentation.

Member information and reporting relationships must only be shown when provided by authorized sources.

## FR-12: Project Explorer

Users must be able to explore projects within an organization.

Each project should provide:
- Project overview.
- Purpose and objectives.
- Product features.
- Business workflows.
- Functional requirements.
- Technical specifications.
- Related documents.
- Connected repositories.
- Related teams.
- Project learning sessions.

## FR-13: Architecture Explorer

The system should identify documented architecture components and relationships.

Supported sections:
- Frontend.
- Backend.
- Database.
- APIs.
- Infrastructure.
- External services.
- Dependencies.
- Communication flows.

Requirements:
- Architecture overview.
- Interactive component visualization.
- Component descriptions.
- Technology identification.
- Relationship visualization.
- Related source documents.
- Related code files where available.

Architecture diagrams must be derived from source evidence. Inferred connections must be labelled as inferred.

## FR-14: Codebase Explorer

The platform must help developers understand connected repositories.

Requirements:
- Repository overview.
- Directory tree.
- File explorer.
- Important file identification.
- Entry-point discovery.
- Technology stack.
- Dependency identification.
- API route discovery.
- Configuration overview.
- Module relationships.
- Code reference navigation.

An Explain This Module feature should allow users to select a module or file and view a structured explanation based on the actual source code.

## FR-15: API Explorer

Requirements:
- API endpoint directory.
- HTTP methods.
- Endpoint descriptions.
- Request parameters.
- Request and response examples where available.
- Authentication requirements.
- Related modules.
- Original documentation references.

Only endpoints found in the supplied documentation or repository should be displayed as verified.

## FR-16: Knowledge Search

The system must provide centralized search across connected sources.

Requirements:
- Full-text search.
- Topic search.
- Document search.
- Repository search.
- Project search.
- Semantic search when enabled.
- Hybrid retrieval.
- Relevant passage display.
- Source citations.
- Search filters.
- Search result navigation.

Initial retrieval pipeline:

1. Search using SQLite FTS5/BM25.
2. Optionally retrieve vector matches.
3. Merge rankings using Reciprocal Rank Fusion.
4. Boost exact title and heading matches.
5. Remove duplicate passages.
6. Return relevant evidence passages.
7. Display original source references.

The initial version should be retrieval-first and must not claim generated answers are correct when no grounded evidence is available.

## FR-17: Developer Getting-Started Guide

Generate a structured development setup guide from project documentation and repositories.

Requirements:
- Prerequisites.
- Software versions.
- Installation commands.
- Environment variables.
- Configuration instructions.
- Database setup.
- Frontend startup.
- Backend startup.
- Build commands.
- Test commands.
- Common errors.
- Troubleshooting references.

The platform must not invent missing secrets or environment values.

## FR-18: Personalized Onboarding Journey

ICECREAM must provide a guided learning journey.

Suggested stages:

1. Welcome to the organization.
2. Understand the organization.
3. Discover your team.
4. Understand the product.
5. Explore the project.
6. Understand the architecture.
7. Explore the codebase.
8. Set up the development environment.
9. Complete knowledge assessments.
10. Understand the first contribution workflow.

The journey should be customizable according to the user's role.

A frontend developer, backend developer, and product manager should not automatically receive identical learning paths.

## FR-19: Progress and Gamification

The platform should make learning engaging through its winter adventure theme.

Learner features:
- Learning completion percentage.
- Quiz scores.
- XP points.
- Achievement badges.
- Learning streaks.
- Topic mastery.
- Completed modules.
- Pending modules.
- Learning history.

Gamification should encourage learning without replacing the actual assessment of understanding.

## FR-20: Administrative Analytics

Administrators should be able to monitor:
- Employee onboarding completion.
- Team onboarding progress.
- Quiz performance.
- Learning activity completion.
- Common knowledge gaps.
- Frequently accessed sources.
- Incomplete onboarding stages.

Analytics must respect organization and project access permissions.

---

# 6. User Interface and Design Requirements

## 6.1 Design Direction

ICECREAM must use the supplied winter-themed visual references as the foundation of its visual identity.

The application should feel like a polished winter adventure game combined with a professional developer workspace.

It must not look like a generic enterprise admin dashboard.

### Visual characteristics

- Snowy mountain landscapes.
- Icy blue backgrounds.
- Snow-capped UI surfaces.
- Glossy rounded buttons.
- Subtle icicle details.
- Soft winter gradients.
- Friendly snowman or ice-cream-inspired mascot.
- Colorful interactive controls.
- Smooth animations.
- Snow particles used selectively.
- Illustrated empty states.

### Color palette

Primary colors:
- Sky Blue: #77DDF5
- Ice Blue: #B8F0FF
- Snow White: #EAFBFF
- Deep Arctic Blue: #174B79

Action colors:
- Orange: #FFAD35
- Berry Pink: #F04468
- Purple: #A65BEB
- Mint Green: #49DB59

Use dark navy or deep blue for readable text and contrast.

### Typography

Recommended font pairing:

**Headings:** Nunito Sans  
**Body and application UI:** Inter

Requirements:
- Clear font hierarchy.
- Consistent font weights.
- Comfortable reading size.
- Strong contrast.
- Readable technical code blocks.
- Consistent spacing and alignment.

Use a monospace font such as JetBrains Mono for code and technical identifiers.

### UI quality requirements

- Clean and uncluttered layouts.
- Consistent component spacing.
- Rounded cards and controls.
- Subtle shadows and highlights.
- Clear active, hover, disabled, and loading states.
- Responsive layouts.
- Accessible contrast.
- Keyboard navigation.
- Proper empty, error, success, and loading states.

Avoid excessive glassmorphism, oversized decorative elements, and excessive animation.

The winter aesthetic must not interfere with reading technical documentation or source code.

## 6.2 Main Application Navigation

Proposed navigation:

**Dashboard**
- Overview
- Recent activity
- Learning progress

**Knowledge Sources**
- Upload documents
- Add website URLs
- Connect GitHub
- Extraction status

**Learning Studio**
- Generate quizzes
- Interactive sessions
- Practice mode
- Assessment mode
- Question library

**Organization**
- Company overview
- Departments
- Team discovery
- People and roles

**Project Explorer**
- Project overview
- Product features
- Business workflows
- Requirements

**Technical Explorer**
- Architecture
- Technology stack
- Codebase
- API explorer
- Dependencies

**Knowledge Center**
- Knowledge search
- Documents and references

**My Journey**
- Onboarding roadmap
- Learning activities
- Achievements
- Progress analytics

**Administration**
- Workspace settings
- Members and permissions
- Source management
- Analytics

---

# 7. Non-Functional Requirements

## 7.1 Performance

- Normal application navigation should feel responsive.
- Search results should be returned quickly for small datasets.
- Upload progress must be visible.
- Processing must not block unrelated API requests.
- Large files must be processed within configured limits.
- Heavy operations must be queued or serialized where necessary.

Initial targets should be validated through testing rather than treated as guaranteed performance.

## 7.2 Reliability

- Failed extraction must be reported.
- Users must be able to retry failed processing.
- Original files must remain stored independently of extraction results.
- Processing operations must be safe to retry.
- Duplicate ingestion must be detected.
- Database backups must be supported.

## 7.3 Security

- Secure authentication.
- Password hashing.
- Protected API routes.
- Role-based authorization.
- Organization-level data isolation.
- Private S3 buckets.
- Short-lived presigned upload URLs.
- HTTPS.
- Input validation.
- File validation.
- Request size limits.
- API rate limiting.
- SSRF protection.
- Secure secret storage.
- Audit logging for sensitive operations.

Uploaded documents and extracted website content must be treated as untrusted data. Instructions found inside documents must never override system security rules.

## 7.4 Scalability

The system must use modular backend components so processing can later move to separate workers without rewriting the frontend.

Potential future improvements:
- PostgreSQL.
- Dedicated background workers.
- Managed queues.
- Larger EC2 instances.
- Dedicated vector databases.
- External embedding and language-model providers.

## 7.5 Accessibility

- Keyboard-accessible controls.
- Clear labels.
- Sufficient contrast.
- Responsive layouts.
- Screen-reader-friendly interactions.
- Avoid communicating quiz correctness through color alone.

---

# 8. Data Model

The initial database should support the following entities.

## 8.1 Core Tables

### users
- id
- name
- email
- password_hash or authentication_provider
- created_at
- updated_at

### organizations
- id
- name
- description
- website
- created_at

### organization_members
- id
- organization_id
- user_id
- role
- joined_at

### projects
- id
- organization_id
- name
- description
- status
- created_at

### project_members
- id
- project_id
- user_id
- role

### sources
- id
- organization_id
- project_id
- source_type
- source_name
- source_url
- storage_key
- status
- created_at
- updated_at

### extracted_documents
- id
- source_id
- title
- content
- metadata
- extraction_status
- created_at

### knowledge_chunks
- id
- document_id
- parent_id
- content
- heading
- page_number
- source_reference
- token_count
- metadata

### topics
- id
- project_id
- name
- description

### knowledge_entities
- id
- project_id
- entity_type
- name
- description
- source_reference
- confidence

### knowledge_relationships
- id
- source_entity_id
- target_entity_id
- relationship_type
- source_reference
- confidence

### quizzes
- id
- project_id
- title
- description
- difficulty
- activity_configuration
- created_by
- created_at

### questions
- id
- quiz_id
- activity_type
- question_text
- options
- correct_answer
- explanation
- evaluation_rubric
- source_reference
- difficulty

### learning_sessions
- id
- user_id
- quiz_id
- status
- score
- started_at
- completed_at

### learning_responses
- id
- session_id
- question_id
- submitted_answer
- correctness
- evaluation_details
- answered_at

### onboarding_journeys
- id
- project_id
- name
- target_role
- configuration

### onboarding_progress
- id
- journey_id
- user_id
- completed_stages
- progress_percentage
- updated_at

All organization-owned data must be scoped by organization and project authorization.

---

# 9. API Requirements

The backend should expose versioned REST APIs under `/api/v1`.

## 9.1 Authentication

- POST /auth/register
- POST /auth/login
- POST /auth/logout
- GET /auth/me

## 9.2 Organizations

- POST /organizations
- GET /organizations
- GET /organizations/{organization_id}
- PATCH /organizations/{organization_id}
- GET /organizations/{organization_id}/members
- POST /organizations/{organization_id}/members

## 9.3 Projects

- POST /projects
- GET /projects
- GET /projects/{project_id}
- PATCH /projects/{project_id}
- GET /projects/{project_id}/overview

## 9.4 Sources

- POST /sources/upload-url
- POST /sources/complete-upload
- POST /sources/url
- POST /sources/github
- GET /sources
- GET /sources/{source_id}
- POST /sources/{source_id}/process
- POST /sources/{source_id}/retry
- DELETE /sources/{source_id}

## 9.5 Extraction and Knowledge

- GET /processing-jobs/{job_id}
- GET /projects/{project_id}/knowledge
- GET /projects/{project_id}/topics
- GET /projects/{project_id}/entities
- GET /projects/{project_id}/relationships
- GET /projects/{project_id}/architecture

## 9.6 Quiz Generation

- POST /projects/{project_id}/quizzes/generate
- GET /projects/{project_id}/quizzes
- GET /quizzes/{quiz_id}
- PATCH /quizzes/{quiz_id}
- POST /quizzes/{quiz_id}/publish

## 9.7 Learning Sessions

- POST /quizzes/{quiz_id}/sessions
- GET /sessions/{session_id}
- POST /sessions/{session_id}/answers
- POST /sessions/{session_id}/complete
- GET /users/me/learning-progress

## 9.8 Knowledge Search

- POST /projects/{project_id}/search
- GET /sources/{source_id}/references/{reference_id}

## 9.9 Onboarding

- GET /projects/{project_id}/journeys
- POST /projects/{project_id}/journeys
- GET /journeys/{journey_id}
- POST /journeys/{journey_id}/progress

All endpoints must validate authentication, organization membership, project permissions, and request payloads.

---

# 10. Quiz Generation and Evaluation Architecture

The quiz engine must be independent from the document parser and user interface.

## 10.1 Generation Pipeline

1. Receive a project, source, or topic selection.
2. Retrieve relevant extracted knowledge records.
3. Identify question-worthy facts and concepts.
4. Classify facts by type.
5. Select suitable activity types.
6. Build questions from source-supported information.
7. Generate answer options or expected answers.
8. Generate explanations.
9. Attach source references.
10. Validate answer correctness and ambiguity.
11. Detect duplicates.
12. Store validated questions.
13. Return the generated learning session.

## 10.2 Initial Generation Strategy

The first MVP should use a retrieval-first, template-driven approach.

It should not require a large local language model on the t3.micro instance.

Question generation can use structured facts, sentence patterns, entity relationships, and deterministic templates.

A future version can add an external language-model provider for richer explanations, more natural question generation, and semantic answer evaluation.

The application must keep the quiz-generation interface provider-independent.

## 10.3 Question Quality Rules

- Every question must have at least one valid source reference.
- Questions must not rely on undocumented facts.
- Distractors must be plausible and unambiguous.
- Answers must be validated against the source.
- Duplicate questions should be removed.
- Ambiguous questions must not be published.
- Questions must be understandable without requiring hidden context.
- If a source changes, affected questions should be marked for review or regeneration.

## 10.4 Short Answer Evaluation

For the initial MVP:
- Use expected keywords and accepted alternatives.
- Use configurable evaluation rubrics.
- Show the expected answer.
- Allow users to review and self-assess when automated grading is inconclusive.

Later, a semantic evaluator can assess the meaning of responses rather than exact wording.

---

# 11. Deployment and Infrastructure

## 11.1 Frontend – Vercel

Deploy the Next.js application to Vercel.

Requirements:
- Production deployment.
- Environment variables.
- Preview deployments.
- API base URL configuration.
- Production domain.
- Secure frontend-to-backend communication.

## 11.2 Backend – AWS EC2

Deploy FastAPI on the selected Amazon EC2 t3.micro instance.

Components:
- Ubuntu Linux.
- Python environment.
- FastAPI.
- Uvicorn.
- Nginx.
- HTTPS.
- Application service management.

The backend must run as a managed system service and restart automatically after failures or server restarts.

## 11.3 Amazon S3

Use a private bucket for:
- Original uploaded documents.
- Website snapshots.
- Repository snapshots where appropriate.
- Generated exports if needed.

Use presigned URLs for browser uploads and controlled backend access for processing.

## 11.4 Amazon EBS

Use persistent block storage for:
- SQLite database.
- FTS5 indexes.
- Vector indexes if enabled.
- Temporary extraction files.
- Processing metadata.

Back up important persistent data.

## 11.5 Monitoring

Configure:
- CloudWatch application logs.
- EC2 CPU monitoring.
- Disk monitoring.
- Memory monitoring through an appropriate agent.
- AWS Budget alerts.

AWS Budget notifications do not automatically stop infrastructure.

## 11.6 Environment Configuration

Example environment variables:

```env
APP_ENV=production
API_PREFIX=/api/v1

DATABASE_URL=sqlite:///./data/icecream.db

AWS_REGION=ap-south-1
AWS_S3_BUCKET=your-private-bucket

JWT_SECRET=replace-with-secure-secret
FRONTEND_ORIGIN=https://your-vercel-domain

MAX_UPLOAD_SIZE_MB=25
MAX_CRAWL_PAGES=30
MAX_CRAWL_CONCURRENCY=2
```

Secrets must be stored securely and must never be committed to source control.

---

# 12. Testing Requirements

## 12.1 Document Extraction Testing

Test:
- Text-based PDF.
- Scanned PDF.
- Multi-column PDF.
- PDF with tables.
- DOCX with headings.
- DOCX with tables.
- Markdown with code blocks.
- Empty documents.
- Corrupted files.
- Unsupported file types.

## 12.2 Website Extraction Testing

Test:
- Static website.
- Documentation portal.
- Sitemap-based website.
- Website with repeated links.
- Website with inaccessible pages.
- Redirecting URLs.
- JavaScript-heavy page.
- Invalid URL.
- Private-network URL.
- Very large page.

## 12.3 Quiz Testing

For every activity type, test:
- Question generation.
- Correct answer.
- Incorrect answer.
- Explanation.
- Source reference.
- Duplicate detection.
- Invalid question rejection.
- Insufficient source information.

## 12.4 Knowledge Accuracy Evaluation

Build a fixed evaluation dataset containing:

- Ordinary PDF questions.
- Table-based questions.
- Website content questions.
- Exact technical names and numbers.
- Questions whose answers are absent from the sources.

Measure:
- Retrieval Recall@5.
- Mean Reciprocal Rank.
- Citation correctness.
- Extraction coverage.
- Question answer validity.
- Duplicate question rate.
- Abstention accuracy.
- Processing latency.

Do not advertise a numerical accuracy percentage until it has been measured using this benchmark.

## 12.5 Security Testing

Test:
- Unauthorized API requests.
- Cross-organization data access.
- Invalid file uploads.
- Malicious URLs.
- SSRF attempts.
- Redirect-based SSRF attempts.
- Expired presigned URLs.
- Invalid JWTs.
- Excessive requests.
- Oversized documents.

---

# 13. MVP Acceptance Criteria

The initial release is considered functional when:

1. A user can create an organization workspace.
2. A user can create a project.
3. A user can upload supported documents.
4. A user can submit website URLs.
5. The system extracts and stores document content.
6. The system preserves original source references.
7. A user can view extraction status and errors.
8. The system organizes extracted knowledge into topics.
9. The system generates all eight supported activity types where suitable source information exists.
10. Every generated question has a source reference.
11. A user can complete an interactive quiz session.
12. The user receives feedback and explanations.
13. The system records session scores and progress.
14. Users can explore organization and team information when available.
15. Users can explore project information.
16. The system can present an evidence-backed architecture overview.
17. Users can search extracted project knowledge.
18. Users can access a structured onboarding journey.
19. The frontend is deployed on Vercel.
20. The backend and storage operate on AWS.
21. Unauthorized users cannot access other organizations' information.

---

# 14. Development Roadmap

## Phase 0 – Reference Research and Planning

- Clone CheeseCake.
- Clone RAGFlow.
- Clone Firecrawl.
- Inspect architectures and source code.
- Record useful patterns and limitations.
- Verify licenses.
- Create the ICECREAM repository.
- Finalize architecture and database schema.

## Phase 1 – Application Foundation

- Next.js frontend.
- Winter design system.
- Authentication.
- Organization workspace.
- Project management.
- FastAPI backend.
- Database setup.
- Vercel deployment.
- AWS EC2 setup.

## Phase 2 – Knowledge Ingestion

- S3 integration.
- Document uploads.
- PDF and DOCX extraction.
- Website extraction.
- GitHub ingestion.
- Extraction status.
- Source metadata.
- Structured knowledge storage.

## Phase 3 – Knowledge and Intelligence

- Topic extraction.
- Entity identification.
- Knowledge organization.
- Chunking.
- Source references.
- Full-text search.
- Hybrid retrieval where resources permit.
- Organization and project information extraction.

## Phase 4 – Quiz Generation Engine

- Question data model.
- Multiple choice generation.
- True or false generation.
- Fill in the blanks.
- Single word answer.
- Short answer.
- Yes or no.
- Odd one out.
- Guess the answer.
- Question validation.
- Duplicate detection.

## Phase 5 – Interactive Learning Studio

- Quiz configuration.
- Learning sessions.
- Question navigation.
- Feedback.
- Explanations.
- Source citations.
- Scores.
- Session history.
- Progress tracking.

## Phase 6 – Exploration Modules

- Organization explorer.
- Team discovery.
- Project explorer.
- Architecture explorer.
- Codebase explorer.
- API explorer.
- Developer setup guide.

## Phase 7 – Onboarding and Gamification

- Personalized onboarding journeys.
- Learning roadmap.
- XP.
- Achievement badges.
- Progress analytics.
- Winter-themed interactive map.

## Phase 8 – Testing and Final Deployment

- Functional testing.
- Security testing.
- Extraction evaluation.
- Quiz validation.
- AWS resource optimization.
- Production deployment.
- Hackathon demo preparation.

---

# 15. Future Enhancements

These features are outside the mandatory initial MVP:

- AI conversational project assistant.
- Semantic short-answer evaluation.
- Adaptive question difficulty.
- AI-generated explanations.
- Automatic learning-path personalization.
- Slack and Microsoft Teams integrations.
- Jira and Linear integrations.
- Pull request explanations.
- Code change impact analysis.
- Automatic documentation updates.
- Team leaderboards.
- Organization-wide knowledge analytics.
- Dedicated background workers.
- PostgreSQL migration.
- Advanced vector retrieval.

---

# 16. Final Product Definition

ICECREAM is an interactive knowledge-to-understanding platform.

It transforms documents, websites, and repositories into structured organizational and technical knowledge, then uses that knowledge to generate interactive learning experiences.

The product combines two central capabilities:

**Explore:** Understand the organization, teams, products, projects, architecture, APIs, and codebase.

**Learn:** Generate quizzes, complete interactive activities, receive explanations, review source evidence, and track onboarding progress.

Its primary differentiator is the connection between knowledge exploration and interactive learning.

A user should not merely read about a new project. They should be able to explore it, test their understanding, discover what they do not know, and build the confidence to contribute.

**ICECREAM – Get the scoop on your new project.**