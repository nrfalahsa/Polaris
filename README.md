<div align="center">
  <img src="./public/logo_polaris.png" alt="Polaris" width="120"/>

  # Polaris

  **A personal Learning Management System for students.**
  Organize course materials, schedules, and tasks in your own private workspace.

  Built with Next.js, React, TypeScript, Turso, and Drizzle ORM.

  [Features](#features) · [Getting Started](#getting-started) · [Deployment](#deployment) · [Security](#security)

  [Bahasa Indonesia](./README.id.md)

</div>

---

## Features

- **Course Materials** -- Store summaries organized by semester and course. Supports a visual editor (WYSIWYG), raw HTML editor, and interactive content that runs safely in an isolated sandbox.
- **Class Schedule** -- Manage your daily schedule with room and lecturer details.
- **To-Do List** -- Track assignments with deadlines and priority levels.
- **Inline Notes** -- Add personal notes directly on any paragraph while reading your materials.
- **Global Search** -- Find materials by title, course, or tags.
- **Progress Tracking** -- Mark materials as studied to track your learning progress.
- **Dark Mode** -- Follows your system preference, or set it manually.
- **Bilingual** -- Available in English and Bahasa Indonesia.

## Creating Materials with AI

You do not need to write HTML manually. The easiest way to create materials:

1. Open ChatGPT, Claude, or your preferred AI assistant.
2. Open the file `docs/ai-style-guide-en.md` (or `docs/ai-style-guide-id.md` for Indonesian) in this repository, and copy its contents as a prompt.
3. Upload or paste your lecturer's material and ask the AI to summarize it.
4. In Polaris, click "Create New Material", choose your preferred editor mode, and paste the result.

If the material contains math formulas in LaTeX format, Polaris renders them automatically.

## Getting Started

### Prerequisites

- Node.js 18 or later
- A Turso account (database, free at [turso.tech](https://turso.tech))
- Google and/or GitHub OAuth credentials (for login)
- Optional: Upstash Redis account (for rate limiting, free at [upstash.com](https://upstash.com))

### Installation

1. Clone and install dependencies:
   ```bash
   git clone https://github.com/nrfalahsa/Polaris.git
   cd polaris
   npm install
   ```

2. Copy the configuration file and fill in your values:
   ```bash
   cp .env.example .env.local
   ```

   Open `.env.local` and fill in the required variables. Each variable is documented inside `.env.example`.

3. Set up the database:
   ```bash
   npx drizzle-kit push
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser. On your first login, Polaris will automatically create sample data (a tutorial material, schedule, and task) to help you explore the features.

## Deployment

1. Make sure all environment variables are configured on your hosting server (see `.env.example` for the full list).

2. Build and start:
   ```bash
   npm run build
   npm run start
   ```

**Important notes for production:**
- Set `SITE_URL` to your actual domain. This is used for OpenGraph and canonical URLs.
- If `UPSTASH_REDIS_REST_URL` is not set, rate limiting is disabled. For public deployments, enabling it is strongly recommended.
- Use `ALLOWED_EMAILS` to restrict who can log in (useful for personal use). Leave it empty to allow anyone to sign up.

## Testing

```bash
npm run test            # Run all tests
npm run test:watch      # Watch mode (re-runs on file changes)
npm run test:coverage   # Coverage report
```

## Security

Polaris applies multiple layers of security:

- Every data-modifying action verifies the user's identity and only accesses data belonging to that user.
- All inputs are validated before reaching the database.
- Material HTML content is sanitized before rendering.
- Interactive content (if any) runs in an isolated iframe that cannot access the main application's data.
- Security headers (CSP, X-Frame-Options, etc.) are applied automatically on every request.
- Rate limiting (when Upstash Redis is configured) caps requests at 100 per minute per IP.

## Data Privacy

- All data you create (materials, schedules, tasks, notes) is only accessible by your own account.
- Deleting your account from the Settings page permanently removes all associated data.
- Authentication uses Google/GitHub OAuth. Polaris only stores your name, email, and profile picture from those accounts. No passwords are stored.

## License

MIT License - see [LICENSE](LICENSE) for details.
