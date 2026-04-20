import { useState } from "react";
import * as XLSX from "xlsx";
import { Download, CheckCircle, Clock, Plus, Trash2, MessageSquare, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminContact() {
  const utils = trpc.useUtils();
  const { data: messages = [], isLoading } = trpc.contact.listMessages.useQuery();
  const { data: categories = [], refetch: refetchCats } = trpc.contact.listAllCategories.useQuery();
  const [newCatName, setNewCatName] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const markMutation = trpc.contact.markProcessed.useMutation({
    onSuccess: () => utils.contact.listMessages.invalidate(),
    onError: e => toast.error(e.message),
  });

  const createCatMutation = trpc.contact.createCategory.useMutation({
    onSuccess: () => { toast.success("已新增分類"); setNewCatName(""); refetchCats(); },
    onError: e => toast.error(e.message),
  });

  const deleteCatMutation = trpc.contact.deleteCategory.useMutation({
    onSuccess: () => { toast.success("已刪除"); refetchCats(); },
  });

  const filtered = messages.filter(m => {
    if (filterStatus === "processed") return m.isProcessed;
    if (filterStatus === "unprocessed") return !m.isProcessed;
    return true;
  });

  const handleExport = () => {
    const headers = ["姓名", "電話", "Email", "聯絡事項", "留言內容", "狀態", "日期"];
    const rows = filtered.map(m => [
      m.name,
      m.phone || "",
      m.email || "",
      m.categoryName || "",
      m.message,
      m.isProcessed ? "已處理" : "未處理",
      new Date(m.createdAt).toLocaleDateString("zh-TW"),
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws["!cols"] = [{ wch: 12 }, { wch: 14 }, { wch: 24 }, { wch: 14 }, { wch: 40 }, { wch: 10 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "聯絡名單");
    XLSX.writeFile(wb, `聯絡名單_${new Date().toLocaleDateString("zh-TW").replace(/\//g, "-")}.xlsx`);
    toast.success("已匯出 Excel 檔案");
  };

  const unprocessedCount = messages.filter(m => !m.isProcessed).length;

  return (
    <AdminLayout title="聯絡訊息管理">
      <Tabs defaultValue="messages">
        <TabsList className="mb-6">
          <TabsTrigger value="messages" className="gap-2">
            訊息列表
            {unprocessedCount > 0 && <span className="bg-orange-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{unprocessedCount}</span>}
          </TabsTrigger>
          <TabsTrigger value="categories">聯絡事項分類</TabsTrigger>
        </TabsList>

        {/* Messages Tab */}
        <TabsContent value="messages">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
              <CardTitle>聯絡訊息列表</CardTitle>
              <div className="flex items-center gap-2">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-32 h-8 text-xs">
                    <SelectValue placeholder="篩選狀態" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部</SelectItem>
                    <SelectItem value="unprocessed">未處理</SelectItem>
                    <SelectItem value="processed">已處理</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={handleExport} className="gap-2 h-8 text-xs">
                  <Download className="w-3 h-3" /> 匯出 CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">載入中...</div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p>尚無訊息</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filtered.map(m => (
                    <div key={m.id} className={`p-4 rounded-lg border transition-colors ${m.isProcessed ? "bg-white" : "bg-orange-50 border-orange-200"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="font-medium text-sm">{m.name}</span>
                            {m.categoryName && (
                              <Badge variant="outline" className="text-xs">{m.categoryName}</Badge>
                            )}
                            <Badge variant={m.isProcessed ? "secondary" : "default"} className={`text-xs ${!m.isProcessed ? "bg-orange-100 text-orange-700 hover:bg-orange-100" : ""}`}>
                              {m.isProcessed ? "已處理" : "未處理"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                            {m.phone && <span>📞 {m.phone}</span>}
                            {m.email && <span>✉️ {m.email}</span>}
                            <span>{new Date(m.createdAt).toLocaleDateString("zh-TW")}</span>
                          </div>
                          <p className="text-sm text-foreground/80 leading-relaxed">{m.message}</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className={`shrink-0 gap-1 text-xs ${m.isProcessed ? "" : "border-green-300 text-green-600 hover:bg-green-50"}`}
                          onClick={() => markMutation.mutate({ id: m.id, isProcessed: !m.isProcessed })}
                        >
                          {m.isProcessed ? <><Clock className="w-3 h-3" /> 標為未處理</> : <><CheckCircle className="w-3 h-3" /> 標為已處理</>}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories">
          <Card>
            <CardHeader>
              <CardTitle>聯絡事項分類管理</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">管理前台聯絡表單的「聯絡事項」下拉選單選項。</p>
              {/* Add new category */}
              <div className="flex gap-2">
                <Input
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  placeholder="輸入新分類名稱..."
                  onKeyDown={e => { if (e.key === "Enter" && newCatName.trim()) createCatMutation.mutate({ name: newCatName.trim() }); }}
                />
                <Button onClick={() => { if (newCatName.trim()) createCatMutation.mutate({ name: newCatName.trim() }); }} disabled={createCatMutation.isPending || !newCatName.trim()} className="gap-2 shrink-0">
                  <Plus className="w-4 h-4" /> 新增
                </Button>
              </div>
              {/* Category list */}
              {categories.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Tag className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p>尚無分類</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {categories.map(cat => (
                    <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border bg-white">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-primary/60" />
                        <span className="text-sm font-medium">{cat.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => { if (confirm(`確定要刪除「${cat.name}」分類？`)) deleteCatMutation.mutate({ id: cat.id }); }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
}
