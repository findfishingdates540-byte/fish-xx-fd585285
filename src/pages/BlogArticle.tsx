import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import DOMPurify from 'isomorphic-dompurify';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PageMeta } from '@/components/seo/PageMeta';
import { PublicHeader, PublicFooter } from '@/components/layout';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { formatArticleDate, normalizeJsonLd } from '@/lib/blog';

const BlogArticle = () => {
  const { slug } = useParams<{ slug: string }>();

  const { data: article, isLoading } = useQuery({
    queryKey: ['blog-article', slug],
    enabled: !!slug,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('slug', slug!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const html = useMemo(
    () => (article?.content_html ? DOMPurify.sanitize(article.content_html) : ''),
    [article?.content_html],
  );

  const faqs = useMemo(() => {
    const raw = Array.isArray(article?.faqs) ? (article!.faqs as unknown[]) : [];
    return raw
      .map((f) => f as { question?: unknown; answer?: unknown })
      .filter((f) => typeof f?.question === 'string' && typeof f?.answer === 'string') as { question: string; answer: string }[];
  }, [article]);

  return (
    <div className="min-h-screen bg-background">
      {article ? (
        <PageMeta
          title={article.meta_title || article.title || 'Fish-X Blog'}
          description={article.meta_description || article.subtitle || ''}
          path={`/blog/${article.slug}`}
          ogImage={article.image_url || undefined}
          jsonLd={normalizeJsonLd(article.json_ld_schema)}
        />
      ) : (
        !isLoading && (
          <PageMeta title="Article not found — Fish-X Blog" description="This article is no longer available." path={`/blog/${slug ?? ''}`} noindex />
        )
      )}
      <PublicHeader />

      <main className="pt-24">
        <div className="mx-auto max-w-3xl px-6 py-12 md:py-16">
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" /> All articles
          </Link>

          {isLoading ? (
            <div className="mt-8 space-y-5">
              <Skeleton className="h-12 w-4/5" />
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : !article ? (
            <div className="py-20 text-center">
              <h1 className="text-3xl font-bold text-foreground">Article not found</h1>
              <p className="mt-3 text-muted-foreground">It may have been moved or unpublished.</p>
              <Button asChild className="mt-6"><Link to="/blog">Back to the blog</Link></Button>
            </div>
          ) : (
            <article lang={article.language_code || undefined}>
              <header className="mt-8">
                {article.category && (
                  <span className="text-sm font-medium uppercase tracking-widest text-primary">{article.category}</span>
                )}
                <h1 className="mt-3 text-4xl md:text-5xl font-bold text-foreground leading-tight">{article.title}</h1>
                {article.subtitle && <p className="mt-4 text-xl text-muted-foreground leading-relaxed">{article.subtitle}</p>}
                <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {article.author_name && <span className="font-medium text-foreground">{article.author_name}</span>}
                  {article.published_at && <time dateTime={article.published_at}>{formatArticleDate(article.published_at)}</time>}
                  {article.read_time && <span>{article.read_time}</span>}
                </div>
              </header>

              {article.image_url && (
                <img
                  src={article.image_url}
                  alt={article.title ?? ''}
                  className="mt-10 aspect-[16/9] w-full rounded-2xl object-cover"
                />
              )}

              <div
                className="prose prose-lg mt-10 max-w-none dark:prose-invert prose-headings:font-bold prose-a:text-primary prose-img:rounded-xl"
                dangerouslySetInnerHTML={{ __html: html }}
              />

              {faqs.length > 0 && (
                <section className="mt-16 border-t border-border pt-10">
                  <h2 className="text-2xl font-bold text-foreground">Frequently asked questions</h2>
                  <dl className="mt-6 space-y-6">
                    {faqs.map((f, i) => (
                      <div key={i}>
                        <dt className="text-lg font-semibold text-foreground">{f.question}</dt>
                        <dd className="mt-2 text-muted-foreground leading-relaxed">{f.answer}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
            </article>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default BlogArticle;
