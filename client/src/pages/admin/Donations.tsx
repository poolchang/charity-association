import { useState } from "react";
import * as XLSX from "xlsx";
import { Download, CheckCircle, Clock, Filter, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminDonations() {
  const utils = trpc.useUtils();
  const { data: donations = [], isLoading } = trpc.donations.listAll.useQuery();
  const { data: projects = [] } = trpc.fundraising.listAll.useQuery();
  const [filterProject, setFilterProject] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const confirmMutation = trpc.donations.confirm.useMutation({
    onSuccess: () => { toast.success("已確認入帳"); utils.donations.listAll.invalidate(); },
    onError: e => toast.error(e.message),
  });

  const deleteMutation = trpc.donations.delete.useMutation({
    onSuccess: () => { toast.success("已刪除捐款記錄"); setDeleteId(null); utils.donations.listAll.invalidate(); },
    onError: e => toast.error(e.message),
  });

  const filtered = donations.filter(d => {
    if (filterProject !== "all" && d.projectId !== parseInt(filterProject)) return false;
    if (filterStatus !== "all" && d.status !== filterStatus) return false;
    return true;
  });

  const handleExport = () => {
    const headers = ["捐款人姓名", "電話", "金額 (NT$)", "匯款末五碼", "專案名稱", "狀態", "捐款日期"];
    const rows = filtered.map(d => {
      const project = projects.find(p => p.id === d.projectId);
      return [
        d.donorName,
        d.phone || "",
        Number(d.amount),
        d.accountLast5 || "",
        project?.title || "",
        d.status === "confirmed" ? "已確認" : "待審核",
        new Date(d.createdAt).toLocaleDateString("zh-TW"),
      ];
    });
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    // Set column widths
    ws["!cols"] = [{ wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 24 }, { wch: 10 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "捐款清單");
    XLSX.writeFile(wb, `捐款清單_${new Date().toLocaleDateString("zh-TW").replace(/\//g, "-")}.xlsx`);
    toast.success("已匯出 Excel 檔案");
  };

  const totalConfirmed = filtered.filter(d => d.status === "confirmed").reduce((s, d) => s + parseFloat(d.amount), 0);
  const totalPending = filtered.filter(d => d.status === "pending").reduce((s, d) => s + parseFloat(d.amount), 0);

  return (
    <AdminLayout title="捐款審核管理">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground mb-1">已確認金額</div>
            <div className="text-xl font-bold text-green-600">NT$ {totalConfirmed.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground mb-1">待審核金額</div>
            <div className="text-xl font-bold text-orange-500">NT$ {totalPending.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs text-muted-foreground mb-1">總筆數</div>
            <div className="text-xl font-bold">{filtered.length} 筆</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
          <CardTitle>捐款名單</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={filterProject} onValueChange={setFilterProject}>
              <SelectTrigger className="w-40 h-8 text-xs">
                <Filter className="w-3 h-3 mr-1" />
                <SelectValue placeholder="篩選專案" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部專案</SelectItem>
                {projects.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.title}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue placeholder="篩選狀態" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部狀態</SelectItem>
                <SelectItem value="pending">待審核</SelectItem>
                <SelectItem value="confirmed">已確認</SelectItem>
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
            <div className="text-center py-12 text-muted-foreground">尚無捐款記錄</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">捐款人</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">電話</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">金額</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">末五碼</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">專案</th>
                    <th className="pb-3 pr-4 font-medium text-muted-foreground">日期</th>
                    <th className="pb-3 font-medium text-muted-foreground">狀態/操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(d => {
                    const project = projects.find(p => p.id === d.projectId);
                    return (
                      <tr key={d.id} className="border-b hover:bg-muted/30 transition-colors">
                        <td className="py-3 pr-4 font-medium">{d.donorName}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{d.phone || "-"}</td>
                        <td className="py-3 pr-4 font-semibold text-primary">NT$ {Number(d.amount).toLocaleString()}</td>
                        <td className="py-3 pr-4 font-mono text-muted-foreground">{d.accountLast5 || "-"}</td>
                        <td className="py-3 pr-4 text-muted-foreground max-w-[120px] truncate">{project?.title || "-"}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{new Date(d.createdAt).toLocaleDateString("zh-TW")}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            {d.status === "confirmed" ? (
                              <Badge variant="default" className="gap-1 bg-green-100 text-green-700 hover:bg-green-100">
                                <CheckCircle className="w-3 h-3" /> 已確認
                              </Badge>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                className="gap-1 h-7 text-xs border-orange-300 text-orange-600 hover:bg-orange-50"
                                onClick={() => confirmMutation.mutate({ id: d.id })}
                                disabled={confirmMutation.isPending}
                              >
                                <Clock className="w-3 h-3" /> 確認入帳
                              </Button>
                            )}
                            <Button
                              size="sm"
                              className="gap-1 h-7 text-xs bg-red-100 text-red-700 hover:bg-red-200 border border-red-300"
                              onClick={() => setDeleteId(d.id)}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="w-3 h-3" /> 刪除
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>確認刪除捐款記錄</AlertDialogTitle>
            <AlertDialogDescription>
              您確定要刪除這筆捐款記錄嗎？此操作無法復原。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (deleteId) deleteMutation.mutate({ id: deleteId });
              }}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "刪除中..." : "確認刪除"}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
