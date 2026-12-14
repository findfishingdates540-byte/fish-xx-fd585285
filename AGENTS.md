# Project Architecture Decisions

- Global route scroll management stores positions by React Router history entry before route DOM replacement, restores them on browser Back after async content is tall enough, and starts new forward navigations at the top; never overwrite an outgoing position with the browser's post-render clamped scroll offset.
- Blog articles live in `public.articles` and are written only by the `articles-webhook` Edge Function (service role, `X-API-Key` checked against `GRANDRANKER_SECRET`); the app only reads them, and article HTML is sanitized before rendering, because the content comes from an external service.
