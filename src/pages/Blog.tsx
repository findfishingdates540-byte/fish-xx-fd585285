import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PageMeta } from '@/components/seo/PageMeta';
import { PublicHeader, PublicFooter } from '@/components/layout';
import { Skeleton } from '@/components/ui/skeleton';
import { formatArticleDate } from '@/lib/blog';

const Blog = () => {
  const { data: articles = [], isLoading, isError } = useQuery({
    queryKey: ['blog-articles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('articles')
        .select('external_id, title, slug, subtitle, meta_description, category, author_name, image_url, read_time, published_at')
        .not('slug', 'is', null)
        .order('published_at', { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Fish-X Blog — Fishing Tips, Spots & Stories"
        description="Fishing tips, spot guides, competition news and stories from the Fish-X angling community."
        path="/blog"
      />
      <PublicHeader />

      <main className="pt-24">
        <section className="px-6 py-16 md:py-20 border-b border-border">
          <div className="max-w-7xl mx-auto">
            <span className="text-sm font-medium tracking-widest uppercase text-muted-foreground">Blog</span>
            <h1 className="mt-4 text-4xl md:text-6xl font-bold text-foreground leading-tight">From the water</h1>
            <p className="mt-4 max-w-2xl text-xl text-muted-foreground leading-relaxed">
              Tips, spot guides and stories for anglers who want to catch more.
            </p>
          </div>
        </section>

        <section className="px-6 py-16">
          <div className="max-w-7xl mx-auto">
            {isLoading ? (
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="space-y-4">
                    <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <p className="text-center text-muted-foreground">We couldn't load the articles. Please try again shortly.</p>
            ) : articles.length === 0 ? (
              <div className="py-16 text-center">
                <h2 className="text-2xl font-semibold text-foreground">No articles yet</h2>
                <p className="mt-2 text-muted-foreground">New stories are on the way — check back soon.</p>
              </div>
            ) : (
              <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {articles.map((a) => (
                  <article key={a.external_id} className="group">
                    <Link to={`/blog/${a.slug}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-2xl">
                      <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-muted">
                        {a.image_url && (
                          <img
                            src={a.image_url}
                            alt={a.title ?? ''}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                      </div>
                      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        {a.category && <span className="font-medium uppercase tracking-wider text-primary">{a.category}</span>}
                        {a.published_at && <time dateTime={a.published_at}>{formatArticleDate(a.published_at)}</time>}
                        {a.read_time && <span>{a.read_time}</span>}
                      </div>
                      <h2 className="mt-2 text-xl font-semibold text-foreground leading-snug group-hover:underline underline-offset-4">
                        {a.title}
                      </h2>
                      {(a.subtitle || a.meta_description) && (
                        <p className="mt-2 text-muted-foreground line-clamp-3">{a.subtitle || a.meta_description}</p>
                      )}
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};

export default Blog;
