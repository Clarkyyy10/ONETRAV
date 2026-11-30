# Sama-sama Savings

Sama-sama Savings is a mobile-first trip planner for shared itineraries, budgets, contributions, expenses, memberships, and activity history. It runs on Next.js 16 and Supabase.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The application source is under `src/app`, with shared components and data helpers under `src/components` and `src/lib`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Database

For a fresh Supabase project, run `supabase/onetrav_setup.sql`, followed by the ordered files in `supabase/migrations/`. Existing installations should apply only migrations they have not already recorded.

The ordered migrations make `trip_members` authoritative, install transactional invitation and trip-lifecycle RPCs, and restrict media writes to owned folders.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
