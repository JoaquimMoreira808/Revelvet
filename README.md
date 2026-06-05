# Projeto Final

A Multi-Agent Faceless System integrated with HubSpot, Stripe, and OpenAI.

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS / Vanilla CSS, Recharts, Lucide React
- **Backend/Runtime**: Bun, TypeScript
- **Database**: SQLite
- **Integrations**: HubSpot, Stripe, OpenAI

## Getting Started

1. Install dependencies:
   ```bash
   bun install
   ```

2. Copy the environment variables:
   ```bash
   cp .env.example .env
   ```
   Fill in your `.env` with the appropriate API keys.

3. Run the development server (frontend + backend):
   ```bash
   bun run dev
   ```

## Scripts

- `bun run dev`: Starts both the Vite frontend and Bun server concurrently.
- `bun run server`: Starts only the Bun backend server.
- `bun run build`: Builds the project for production.
- `bun run preview`: Previews the production build.
