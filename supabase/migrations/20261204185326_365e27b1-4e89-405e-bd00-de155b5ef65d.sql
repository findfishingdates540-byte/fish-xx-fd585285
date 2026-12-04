CREATE TABLE public.articles (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  external_id text NOT NULL UNIQUE,
  title text,
  slug text UNIQUE,
  content_html text,
  content_markdown text,
  meta_title text,
  meta_description text,
  subtitle text,
  category text,
  author_name text,
  image_url text,
  read_time text,
  word_count int,
  tags jsonb,
  faqs jsonb,
  json_ld_schema jsonb,
  language_code text,
  published_at timestamptz,
  updated_at timestamptz DEFAULT now()
);

GRANT SELECT ON public.articles TO anon, authenticated;
GRANT ALL ON public.articles TO service_role;

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Articles are publicly readable"
ON public.articles FOR SELECT
TO anon, authenticated
USING (true);

CREATE INDEX articles_published_at_idx ON public.articles (published_at DESC);