import { Link } from "wouter";
import { Plus, Edit, Trash2, Eye, EyeOff, Calendar, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminNews() {
  const utils = trpc.useUtils();
  const { data: news = [], isLoading } = trpc.news.listAll.useQuery();

  const deleteMutation = trpc.news.delete.useMutation({
    onSuccess: () => { toast.success("已刪除"); utils.news.listAll.invalidate(); },
    onError: e => toast.error(e.message),
  });

  const toggleMutation = trpc.news.update.useMutation({
    onSuccess: () => { utils.news.listAll.invalidate(); },
    onError: e => toast.error(e.message),
  });

  const formatDate = (d: Date | string) => new Date(d).toLocaleDateString("zh-TW");

  return (
    <AdminLayout title="活動訊息管理">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>活動訊息列表</CardTitle>
          <Link href="/admin/news/new">
            <Button className="gap-2"><Plus className="w-4 h-4" /> 新增消息</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">載入中...</div>
          ) : news.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Newspaper className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p>尚無活動訊息，請新增</p>
            </div>
          ) : (
            <div className="space-y-3">
              {news.map(item => (
                <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg border bg-white hover:shadow-sm transition-shadow">
                  {item.thumbnailUrl ? (
                    <img src={item.thumbnailUrl} alt="" className="w-16 h-12 object-cover rounded shrink-0" />
                  ) : (
                    <div className="w-16 h-12 bg-muted rounded shrink-0 flex items-center justify-center">
                      <Newspaper className="w-5 h-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{item.title}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" /> {formatDate(item.publishedAt)}
                      </div>
                      <Badge variant={item.isPublished ? "default" : "secondary"} className="text-xs">
                        {item.isPublished ? "已發佈" : "草稿"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      title={item.isPublished ? "設為草稿" : "發佈"}
                      onClick={() => toggleMutation.mutate({ id: item.id, isPublished: !item.isPublished })}
                    >
                      {item.isPublished ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                    <Link href={`/admin/news/${item.id}/edit`}>
                      <Button variant="outline" size="sm"><Edit className="w-4 h-4" /></Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm("確定要刪除此消息？")) deleteMutation.mutate({ id: item.id });
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
