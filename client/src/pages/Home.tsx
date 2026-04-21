import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { ChevronLeft, ChevronRight, ArrowRight, Calendar, Heart, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FrontLayout } from "@/components/FrontLayout";
import { trpc } from "@/lib/trpc";

// ─── Banner Carousel ──────────────────────────────────────────────────────────

function BannerCarousel() {
  const { data: banners = [] } = trpc.banners.list.useQuery();
  const [current, setCurrent] = useState(0);

  const prev = useCallback(() => setCurrent(c => (c - 1 + banners.length) % banners.length), [banners.length]);
  const next = useCallback(() => setCurrent(c => (c + 1) % banners.length), [banners.length]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(next, 5000);
    return () => clearInterval(timer);
  }, [banners.length, next]);

  if (banners.length === 0) {
    return (
      <div className="relative w-full h-64 md:h-96 lg:h-[500px] bg-gradient-to-br from-primary/20 via-accent to-secondary flex items-center justify-center overflow-hidden">
        <div className="text-center px-6">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl md:text-4xl font-bold text-primary mb-3">社團法人中華唯心慈善關懷協會</h1>
          <p className="text-muted-foreground text-sm md:text-base max-w-md mx-auto">
            傳遞愛與希望，關懷每一個需要幫助的生命
          </p>
          <div className="mt-6 flex gap-3 justify-center">
            <Link href="/fundraising">
              <Button className="gap-2">
                <Heart className="w-4 h-4" /> 立即捐款
              </Button>
            </Link>
            <Link href="/about">
              <Button variant="outline" className="gap-2">
                了解協會 <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-64 md:h-96 lg:h-[500px] overflow-hidden group">
      {banners.map((banner, idx) => (
        <div
          key={banner.id}
          className={`absolute inset-0 transition-opacity duration-700 ${idx === current ? "opacity-100" : "opacity-0"}`}
        >
          {banner.linkUrl ? (
            <a href={banner.linkUrl} target="_blank" rel="noopener noreferrer">
              <img src={banner.imageUrl} alt={banner.altText || ""} className="w-full h-full object-cover" />
            </a>
          ) : (
            <img src={banner.imageUrl} alt={banner.altText || ""} className="w-full h-full object-cover" />
          )}
        </div>
      ))}

      {banners.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
            {banners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrent(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${idx === current ? "bg-white w-6" : "bg-white/50"}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Latest News ──────────────────────────────────────────────────────────────

function LatestNews() {
  const { data: news = [] } = trpc.news.listRecent.useQuery();

  const formatDate = (d: Date | string) => new Date(d).toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric" });
  const truncate = (text: string, len = 50) => {
    const plain = text.replace(/<[^>]+>/g, "");
    return plain.length > len ? plain.slice(0, len) + "..." : plain;
  };

  return (
    <section className="py-12 bg-white">
      <div className="container">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-foreground">最新消息</h2>
            <div className="w-12 h-1 bg-primary rounded-full mt-2" />
          </div>
          <Link href="/news">
            <Button variant="outline" size="sm" className="gap-1">
              查看全部 <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {news.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">目前尚無消息</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {news.map(item => (
              <Link key={item.id} href={`/news/${item.id}`}>
                <Card className="h-full hover:shadow-md transition-shadow cursor-pointer group">
                  {item.thumbnailUrl && (
                    <div className="aspect-video overflow-hidden rounded-t-lg">
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}
                  <CardContent className="p-4">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                      <Calendar className="w-3 h-3" />
                      {formatDate(item.publishedAt)}
                    </div>
                    <h3 className="font-semibold text-foreground mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                      {item.title}
                    </h3>
                    {item.content && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {truncate(item.content, 50)}
                        {item.content.replace(/<[^>]+>/g, "").length > 50 && (
                          <span className="text-primary font-medium"> [more]</span>
                        )}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Active Fundraising ───────────────────────────────────────────────────────

function ActiveFundraising() {
  const { data: projects = [] } = trpc.fundraising.listActive.useQuery();
  const displayProjects = projects.slice(0, 3);

  const calcPercent = (collected: string, target: string) => {
    const c = parseFloat(collected);
    const t = parseFloat(target);
    if (!t) return 0;
    return Math.min(Math.round((c / t) * 100), 100);
  };

  const formatAmount = (amount: string) =>
    Number(amount).toLocaleString("zh-TW");

  return (
    <section className="py-12 bg-secondary/30">
      <div className="container">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-foreground">進行中募款專案</h2>
            <div className="w-12 h-1 bg-primary rounded-full mt-2" />
          </div>
          <Link href="/fundraising">
            <Button variant="outline" size="sm" className="gap-1">
              查看全部 <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {displayProjects.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">目前尚無進行中的募款專案</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayProjects.map(project => {
              const percent = calcPercent(project.collectedAmount, project.targetAmount);
              return (
                <Link key={project.id} href={`/fundraising/${project.id}`}>
                  <Card className="h-full hover:shadow-md transition-shadow cursor-pointer group overflow-hidden">
                    {project.imageUrl ? (
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={project.imageUrl}
                          alt={project.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    ) : (
                      <div className="aspect-video bg-gradient-to-br from-primary/10 to-accent flex items-center justify-center">
                        <Heart className="w-12 h-12 text-primary/40" />
                      </div>
                    )}
                    <CardContent className="p-4">
                      <Badge className="mb-2 bg-green-100 text-green-700 border-green-200">進行中</Badge>
                      <h3 className="font-semibold text-foreground mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                        {project.title}
                      </h3>
                      {project.description && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {project.description.replace(/<[^>]+>/g, "").slice(0, 50)}...
                        </p>
                      )}
                      {/* Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>已募得 NT$ {formatAmount(project.collectedAmount)}</span>
                          <span>{percent}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-1000"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Target className="w-3 h-3" />
                          目標 NT$ {formatAmount(project.targetAmount)}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

// ─── Home Page ────────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <FrontLayout>
      <BannerCarousel />
      <LatestNews />
      <ActiveFundraising />

      {/* CTA Section */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="container text-center">
          <Heart className="w-12 h-12 mx-auto mb-4 opacity-80" />
          <h2 className="text-2xl md:text-3xl font-bold mb-4">您的愛心，改變一個生命</h2>
          <p className="opacity-80 mb-8 max-w-md mx-auto">
            每一筆捐款都是對弱勢族群最直接的支持，讓我們一起傳遞溫暖
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link href="/fundraising">
              <Button variant="secondary" size="lg" className="gap-2">
                <Heart className="w-5 h-5" /> 立即捐款
              </Button>
            </Link>
            <Link href="/contact">
              <Button variant="outline" size="lg" className="gap-2 border-white text-white hover:bg-white hover:text-primary">
                加入我們
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </FrontLayout>
  );
}
