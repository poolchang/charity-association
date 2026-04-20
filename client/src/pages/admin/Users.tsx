import { useState } from "react";
import { Plus, Trash2, Key, Users as UsersIcon, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminUsers() {
  const utils = trpc.useUtils();
  const { data: users = [], isLoading } = trpc.admin.listUsers.useQuery();
  const { data: me } = trpc.admin.me.useQuery();

  const [createDialog, setCreateDialog] = useState(false);
  const [pwDialog, setPwDialog] = useState<{ open: boolean; userId?: number; username?: string }>({ open: false });
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newPw, setNewPw] = useState("");

  const createMutation = trpc.admin.createUser.useMutation({
    onSuccess: () => {
      toast.success("管理員已建立");
      setCreateDialog(false);
      setNewUsername(""); setNewPassword(""); setNewDisplayName("");
      utils.admin.listUsers.invalidate();
    },
    onError: e => toast.error(e.message),
  });

  const deleteMutation = trpc.admin.deleteUser.useMutation({
    onSuccess: () => { toast.success("已刪除"); utils.admin.listUsers.invalidate(); },
    onError: e => toast.error(e.message),
  });

  const updatePwMutation = trpc.admin.updatePassword.useMutation({
    onSuccess: () => { toast.success("密碼已更新"); setPwDialog({ open: false }); setNewPw(""); },
    onError: e => toast.error(e.message),
  });

  return (
    <AdminLayout title="管理員帳號管理">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>管理員列表</CardTitle>
          <Button onClick={() => setCreateDialog(true)} className="gap-2">
            <Plus className="w-4 h-4" /> 新增管理員
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">載入中...</div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <UsersIcon className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p>尚無管理員帳號</p>
            </div>
          ) : (
            <div className="space-y-3">
              {users.map(user => (
                <div key={user.id} className="flex items-center gap-3 p-4 rounded-lg border bg-white">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5 text-primary/60" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{user.username}</span>
                      {me?.adminId === user.id && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">目前登入</span>}
                    </div>
                    {user.displayName && <div className="text-xs text-muted-foreground">{user.displayName}</div>}
                    <div className="text-xs text-muted-foreground">建立於 {new Date(user.createdAt).toLocaleDateString("zh-TW")}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => setPwDialog({ open: true, userId: user.id, username: user.username })}>
                      <Key className="w-3 h-3" /> 修改密碼
                    </Button>
                    {me?.adminId !== user.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => { if (confirm(`確定要刪除管理員「${user.username}」？`)) deleteMutation.mutate({ id: user.id }); }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 p-3 bg-muted/30 rounded-lg text-xs text-muted-foreground">
            <strong>預設帳號：</strong>admin / <strong>預設密碼：</strong>admin123（請登入後立即修改密碼）
          </div>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={createDialog} onOpenChange={open => !open && setCreateDialog(false)}>
        <DialogContent>
          <DialogHeader><DialogTitle>新增管理員</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1 block">帳號 *（至少 3 個字元）</Label>
              <Input value={newUsername} onChange={e => setNewUsername(e.target.value)} placeholder="請輸入帳號" />
            </div>
            <div>
              <Label className="mb-1 block">顯示名稱</Label>
              <Input value={newDisplayName} onChange={e => setNewDisplayName(e.target.value)} placeholder="請輸入顯示名稱" />
            </div>
            <div>
              <Label className="mb-1 block">密碼 *（至少 6 個字元）</Label>
              <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="請輸入密碼" />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setCreateDialog(false)}>取消</Button>
              <Button
                className="flex-1"
                disabled={createMutation.isPending}
                onClick={() => {
                  if (!newUsername.trim() || newUsername.length < 3) { toast.error("帳號至少 3 個字元"); return; }
                  if (!newPassword || newPassword.length < 6) { toast.error("密碼至少 6 個字元"); return; }
                  createMutation.mutate({ username: newUsername, password: newPassword, displayName: newDisplayName || undefined });
                }}
              >
                {createMutation.isPending ? "建立中..." : "建立"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={pwDialog.open} onOpenChange={open => !open && setPwDialog({ open: false })}>
        <DialogContent>
          <DialogHeader><DialogTitle>修改密碼 - {pwDialog.username}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1 block">新密碼 *（至少 6 個字元）</Label>
              <Input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="請輸入新密碼" />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setPwDialog({ open: false })}>取消</Button>
              <Button
                className="flex-1"
                disabled={updatePwMutation.isPending}
                onClick={() => {
                  if (!newPw || newPw.length < 6) { toast.error("密碼至少 6 個字元"); return; }
                  if (!pwDialog.userId) return;
                  updatePwMutation.mutate({ id: pwDialog.userId, password: newPw });
                }}
              >
                {updatePwMutation.isPending ? "更新中..." : "更新密碼"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
