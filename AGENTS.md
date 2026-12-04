# Project Architecture Decisions

- Global route scroll management stores positions by React Router history entry, restores them on browser Back, and starts new forward navigations at the top so users return to their previous list context.
- Blog articles live in `public.articles` and are written only by the `articles-webhook` Edge Function (service role, `X-API-Key` checked against `GRANDRANKER_SECRET`); the app only reads them, and article HTML is sanitized before rendering, because the content comes from an external service.
