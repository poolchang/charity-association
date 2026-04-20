import { Link } from "wouter";
import { Plus, Edit, Trash2, Heart, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminFundraising() {
  const utils = trpc.useUtils();
  const { data: projects = [], isLoading } = trpc.fundraising.listAll.useQuery();

  const deleteMutation = trpc.fundraising.delete.useMutation({
    onSuccess: () => { toast.success("已刪除"); utils.fundraising.listAll.invalidate(); },
    onError: e => toast.error(e.message),
  });

  const toggleStatusMutation = trpc.fundraising.update.useMutation({
    onSuccess: () => { utils.fundraising.listAll.invalidate(); },
  });

  const formatAmount = (a: string) => Number(a).toLocaleString("zh-TW");

  return (
    <AdminLayout title="募款專案管理">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>募款專案列表</CardTitle>
          <Link href="/admin/fundraising/new">
            <Button className="gap-2"><Plus className="w-4 h-4" /> 新增專案</Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">載入中...</div>
          ) : projects.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Heart className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p>尚無募款專案，請新增</p>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map(project => {
                const percent = Math.min(
                  Math.round((parseFloat(project.collectedAmount) / parseFloat(project.targetAmount)) * 100),
                  100
                );
                return (
                  <div key={project.id} className="p-4 rounded-lg border bg-white hover:shadow-sm transition-shadow">
                    <div className="flex items-start gap-3">
                      {project.imageUrl ? (
                        <img src={project.imageUrl} alt="" className="w-16 h-12 object-cover rounded shrink-0" />
                      ) : (
                        <div className="w-16 h-12 bg-muted rounded shrink-0 flex items-center justify-center">
                          <Heart className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm truncate">{project.title}</span>
                          <Badge variant={project.status === "active" ? "default" : "secondary"} className="text-xs shrink-0">
                            {project.status === "active" ? "進行中" : "已結案"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                          <span className="flex items-center gap-1"><Target className="w-3 h-3" /> 目標 NT$ {formatAmount(project.targetAmount)}</span>
                          <span>已募 NT$ {formatAmount(project.collectedAmount)}</span>
                          <span className="text-primary font-medium">{percent}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                          <div className="h-full bg-primary rounded-full" style={{ width: `${percent}%` }} />
                        </div>
                        {project.endDate && (
                          <div className="text-xs text-muted-foreground mt-1">
                            截止：{new Date(project.endDate).toLocaleDateString("zh-TW")}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleStatusMutation.mutate({ id: project.id, status: project.status === "active" ? "closed" : "active" })}
                          className="text-xs"
                        >
                          {project.status === "active" ? "結案" : "重啟"}
                        </Button>
                        <Link href={`/admin/fundraising/${project.id}/edit`}>
                          <Button variant="outline" size="sm"><Edit className="w-4 h-4" /></Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => { if (confirm("確定要刪除此專案？")) deleteMutation.mutate({ id: project.id }); }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
