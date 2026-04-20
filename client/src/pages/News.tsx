import { useState } from "react";
import { Link } from "wouter";
import { Calendar, FileDown, ZoomIn, ArrowLeft, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { FrontLayout } from "@/components/FrontLayout";
import { trpc } from "@/lib/trpc";

// ─── News List ────────────────────────────────────────────────────────────────

export default function NewsList() {
  const { data: news = [], isLoading } = trpc.news.list.useQuery();

  const formatDate = (d: Date | string) =>
    new Date(d).toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric" });

  const truncate = (html: string, len = 50) => {
    const plain = html.replace(/<[^>]+>/g, "");
    return plain.length > len ? plain.slice(0, len) + "..." : plain;
  };

  return (
    <FrontLayout>
      <div className="bg-gradient-to-br from-primary/10 via-accent/30 to-secondary/20 py-12">
        <div className="container text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">活動與消息</h1>
          <div className="w-16 h-1 bg-primary rounded-full mx-auto" />
        </div>
      </div>

      <section className="py-12">
        <div className="container max-w-4xl mx-auto">
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex gap-4 p-4 bg-white rounded-xl">
                  <Skeleton className="w-24 h-20 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : news.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Newspaper className="w-12 h-12 mx-auto mb-4 opacity-40" />
              <p>目前尚無消息</p>
            </div>
          ) : (
            <div className="space-y-4">
              {news.map(item => (
                <Link key={item.id} href={`/news/${item.id}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer group">
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-24 h-20 object-cover rounded-lg shrink-0 group-hover:opacity-90 transition-opacity"
                          />
                        ) : (
                          <div className="w-24 h-20 bg-primary/10 rounded-lg shrink-0 flex items-center justify-center">
                            <Newspaper className="w-8 h-8 text-primary/40" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(item.publishedAt)}
                          </div>
                          <h3 className="font-semibold text-foreground mb-1 line-clamp-1 group-hover:text-primary transition-colors">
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
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </FrontLayout>
  );
}

// ─── News Detail ──────────────────────────────────────────────────────────────

export function NewsDetail({ id }: { id: number }) {
  const { data, isLoading } = trpc.news.getById.useQuery({ id });
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  const formatDate = (d: Date | string) =>
    new Date(d).toLocaleDateString("zh-TW", { year: "numeric", month: "long", day: "numeric" });

  const getFileIcon = (mimeType?: string | null) => {
    if (!mimeType) return "📎";
    if (mimeType.includes("pdf")) return "📄";
    if (mimeType.includes("word") || mimeType.includes("docx")) return "📝";
    if (mimeType.includes("presentation") || mimeType.includes("pptx")) return "📊";
    return "📎";
  };

  return (
    <FrontLayout>
      <div className="py-12">
        <div className="container max-w-3xl mx-auto">
          <Link href="/news">
            <Button variant="ghost" size="sm" className="mb-6 gap-2">
              <ArrowLeft className="w-4 h-4" /> 返回列表
            </Button>
          </Link>

          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : !data ? (
            <div className="text-center py-16 text-muted-foreground">
              <p>找不到此消息</p>
            </div>
          ) : (
            <article className="bg-white rounded-xl shadow-sm overflow-hidden">
              {data.thumbnailUrl && (
                <img src={data.thumbnailUrl} alt={data.title} className="w-full h-64 object-cover" />
              )}
              <div className="p-6 md:p-8">
                <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
                  <Calendar className="w-4 h-4" />
                  {formatDate(data.publishedAt)}
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-6">{data.title}</h1>

                {data.content && (
                  <div
                    className="prose max-w-none text-foreground leading-relaxed mb-8
                      [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-primary [&_h1]:mb-3
                      [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-primary [&_h2]:mb-2
                      [&_p]:mb-4 [&_p]:leading-relaxed
                      [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
                      [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
                      [&_li]:mb-1
                      [&_img]:rounded-lg [&_img]:max-w-full [&_img]:my-4
                      [&_a]:text-primary [&_a]:underline"
                    dangerouslySetInnerHTML={{ __html: data.content }}
                  />
                )}

                {/* Photos */}
                {data.photos.length > 0 && (
                  <div className="mb-8">
                    <h3 className="font-semibold text-foreground mb-4">活動照片</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {data.photos.map(photo => (
                        <div
                          key={photo.id}
                          className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group"
                          onClick={() => setLightboxPhoto(photo.photoUrl)}
                        >
                          <img
                            src={photo.photoUrl}
                            alt=""
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                            <ZoomIn className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Attachments */}
                {data.attachments.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-foreground mb-4">相關檔案下載</h3>
                    <div className="space-y-2">
                      {data.attachments.map(att => (
                        <a
                          key={att.id}
                          href={att.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 p-3 rounded-lg border hover:bg-accent transition-colors"
                        >
                          <span className="text-xl">{getFileIcon(att.mimeType)}</span>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm truncate">{att.fileName}</div>
                            {att.fileSize && (
                              <div className="text-xs text-muted-foreground">
                                {(att.fileSize / 1024 / 1024).toFixed(2)} MB
                              </div>
                            )}
                          </div>
                          <FileDown className="w-4 h-4 text-muted-foreground shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>
      </div>

      {/* Lightbox */}
      <Dialog open={!!lightboxPhoto} onOpenChange={() => setLightboxPhoto(null)}>
        <DialogContent className="max-w-4xl p-2 bg-black border-none">
          {lightboxPhoto && (
            <img src={lightboxPhoto} alt="" className="w-full h-auto max-h-[85vh] object-contain rounded" />
          )}
        </DialogContent>
      </Dialog>
    </FrontLayout>
  );
}
