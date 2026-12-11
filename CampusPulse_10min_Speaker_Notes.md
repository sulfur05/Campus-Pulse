# CampusPulse — 10-minute presentation notes

**Pacing:** 0:30, 0:55, 0:55, 1:00, 1:10, 1:00, 1:00, 0:50, 1:00, 1:40 = **10:00**. Keep the interface slides moving; the images are report snapshots with sample records, not live campus statistics.

## 1. CampusPulse — 0:30

Good morning. We’re presenting CampusPulse, a campus information and issue-management platform for students and administrators. The idea is to bring campus answers, issue reporting, and the follow-up process into one connected experience. We’ll focus on the problem, the implemented workflows, how the system is built, and what we would measure in a campus pilot.

## 2. The problem — 0:55

Campus information often lives in different places: notices, documents, websites, and group chats. When a student has a problem, they may not know which department should handle it or how to track progress. Administrators also receive reports in separate channels, making similar issues harder to recognize. CampusPulse addresses this coordination gap. It gives students a common starting point and gives administrators a shared place to review and manage campus activity.

## 3. One platform, two experiences — 0:55

The product has two connected sides. Students can ask questions, submit and track complaints, and use campus services. Administrators can review complaint queues, manage statuses, review possible duplicates, and moderate shared content. These are linked through common records and workflows. The goal is not to replace department expertise; it is to make intake, routing, and follow-through easier to see.

## 4. Student portal — 1:00

This screen shows the student portal concept: a central place to orient yourself, see reports, and move into campus services. A student signs in through institutional email verification, can submit a report with a location and description, and can later follow status updates. The portal also includes events, marketplace, lost and found, and study materials. The image uses local sample records from the project report, so these figures are illustrative rather than campus-wide results.

## 5. Complaint intelligence — 1:10

When a complaint is submitted, the system analyzes its title, description, and location. Semantic classification suggests a category and responsible department. A rule-based component estimates priority from the complaint text. A duplicate detector compares semantic similarity alongside location and time context, then presents possible matches for staff review. For example, several students describing a Wi-Fi outage near the reading hall may be related. The system flags candidates; administrators decide whether reports belong together and manage the response.

## 6. Campus knowledge assistant — 1:00

The assistant is designed for questions in everyday language. It embeds the question, retrieves relevant passages from the campus document collection using ChromaDB and sentence embeddings, and uses an LLM to form a contextual answer with source references. When the collection has no relevant information, it can say it could not find a supported answer. This is useful for procedures and circulars, while keeping the source document visible so students can check the original guidance.

## 7. Administrator workspace — 1:00

Administrators can search and filter complaint records, review details, assign responsibility, and update status. Potential duplicate reports go through a separate review workflow. The admin portal also manages campus events and moderates marketplace, lost-and-found, and study-material content. The screenshot is a sample UI snapshot. In the current analytics screen, some chart breakdowns are explicitly illustrative where the backend does not yet provide live data; we do not present those as measured campus outcomes.

## 8. Campus services — 0:50

The project extends beyond complaints. Events support publishing and RSVPs. Marketplace listings let students contact one another, but the app does not process payments. Lost and found supports posts, claims, and reports. Study materials support PDF sharing, downloads, bookmarks, and helpful votes. Each service has administrator moderation controls, which matters because students contribute much of the content.

## 9. Architecture and safeguards — 1:00

The frontend uses React and Vite. A FastAPI backend handles authentication and application workflows, with SQLAlchemy and SQLite for local data storage. Complaint analysis combines semantic classification and duplicate matching with rule-based priority detection. The knowledge assistant uses a separate retrieval pipeline with ChromaDB, sentence embeddings, and Groq for generation. Student and admin access are separated through role checks and HttpOnly session cookies. The current SQLite setup is suited to development; deployment and operational hardening are future work.

## 10. Pilot and close — 1:40

CampusPulse is implemented as a working project, but its institutional impact still needs to be measured. The next step is a small pilot with students and the campus teams who handle facilities and services. We would measure how quickly reports reach the right team, how long resolution takes, whether students find source-backed answers useful, and how often duplicate suggestions are confirmed by staff. We would also gather feedback on accessibility and the moderation workload. Only after that evaluation should we prioritize extensions such as multilingual support or integration with official campus systems. Our aim is simple: make it easier to find information, report an issue, and help campus teams act with better context. Thank you—we’re happy to take questions.
