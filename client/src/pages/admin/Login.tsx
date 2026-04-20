import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Heart, Lock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminLogin() {
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const { data: admin } = trpc.admin.me.useQuery();

  useEffect(() => {
    if (admin) navigate("/admin/dashboard");
  }, [admin, navigate]);

  const loginMutation = trpc.admin.login.useMutation({
    onSuccess: () => {
      toast.success("登入成功！");
      navigate("/admin/dashboard");
    },
    onError: (err) => toast.error(err.message || "登入失敗"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) { toast.error("請填寫帳號與密碼"); return; }
    loginMutation.mutate({ username, password });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-accent/20 to-secondary/20 p-4">
      <Card className="w-full max-w-sm shadow-lg">
        <CardHeader className="text-center pb-4">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <Heart className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-xl">後台管理系統</CardTitle>
          <p className="text-sm text-muted-foreground">中華唯心慈善關懷協會</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="username" className="mb-1 block">帳號</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="請輸入管理員帳號"
                  className="pl-9"
                  autoComplete="username"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="password" className="mb-1 block">密碼</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="請輸入密碼"
                  className="pl-9"
                  autoComplete="current-password"
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? "登入中..." : "登入"}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground text-center mt-4">
            預設帳號：admin / 密碼：admin123
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
