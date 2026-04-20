import { Link } from "wouter";
import { Newspaper, Heart, MessageSquare, Users, ArrowRight, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";

export default function AdminDashboard() {
  const { data: news = [] } = trpc.news.listAll.useQuery();
  const { data: projects = [] } = trpc.fundraising.listAll.useQuery();
  const { data: donations = [] } = trpc.donations.listAll.useQuery();
  const { data: messages = [] } = trpc.contact.listMessages.useQuery();

  const pendingDonations = donations.filter(d => d.status === "pending").length;
  const unprocessedMessages = messages.filter(m => !m.isProcessed).length;
  const activeProjects = projects.filter(p => p.status === "active").length;

  const stats = [
    { label: "活動消息", value: news.length, icon: Newspaper, href: "/admin/news", color: "text-blue-600 bg-blue-50" },
    { label: "進行中專案", value: activeProjects, icon: Heart, href: "/admin/fundraising", color: "text-green-600 bg-green-50" },
    { label: "待審核捐款", value: pendingDonations, icon: TrendingUp, href: "/admin/donations", color: "text-orange-600 bg-orange-50" },
    { label: "未處理訊息", value: unprocessedMessages, icon: MessageSquare, href: "/admin/contact", color: "text-purple-600 bg-purple-50" },
  ];

  const recentDonations = donations.slice(0, 5);
  const recentMessages = messages.slice(0, 5);

  return (
    <AdminLayout title="儀表板">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map(stat => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Donations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">最近捐款記錄</CardTitle>
            <Link href="/admin/donations">
              <Button variant="ghost" size="sm" className="gap-1 text-xs">查看全部 <ArrowRight className="w-3 h-3" /></Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentDonations.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">尚無捐款記錄</p>
            ) : (
              <div className="space-y-3">
                {recentDonations.map(d => (
                  <div key={d.id} className="flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium">{d.donorName}</div>
                      <div className="text-xs text-muted-foreground">{new Date(d.createdAt).toLocaleDateString("zh-TW")}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-primary">NT$ {Number(d.amount).toLocaleString()}</div>
                      <div className={`text-xs ${d.status === "confirmed" ? "text-green-600" : "text-orange-500"}`}>
                        {d.status === "confirmed" ? "已確認" : "待審核"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Messages */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">最近聯絡訊息</CardTitle>
            <Link href="/admin/contact">
              <Button variant="ghost" size="sm" className="gap-1 text-xs">查看全部 <ArrowRight className="w-3 h-3" /></Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentMessages.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">尚無聯絡訊息</p>
            ) : (
              <div className="space-y-3">
                {recentMessages.map(m => (
                  <div key={m.id} className="flex items-start justify-between text-sm gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">{m.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{m.message}</div>
                    </div>
                    <div className={`text-xs shrink-0 px-2 py-0.5 rounded-full ${m.isProcessed ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"}`}>
                      {m.isProcessed ? "已處理" : "未處理"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Links */}
      <Card className="mt-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">快速操作</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Link href="/admin/news/new"><Button variant="outline" size="sm" className="gap-2"><Newspaper className="w-4 h-4" /> 新增消息</Button></Link>
            <Link href="/admin/fundraising/new"><Button variant="outline" size="sm" className="gap-2"><Heart className="w-4 h-4" /> 新增募款專案</Button></Link>
            <Link href="/admin/config"><Button variant="outline" size="sm" className="gap-2"><Users className="w-4 h-4" /> 系統設定</Button></Link>
          </div>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
