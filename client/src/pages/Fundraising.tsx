import { useState } from "react";
import { Link } from "wouter";
import { Heart, Target, ArrowLeft, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FrontLayout } from "@/components/FrontLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

// ─── Donation Form ────────────────────────────────────────────────────────────

interface DonationFormProps {
  projectId: number;
  projectTitle: string;
  open: boolean;
  onClose: () => void;
}

function DonationForm({ projectId, projectTitle, open, onClose }: DonationFormProps) {
  const [donors, setDonors] = useState([{ name: "" }]);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [accountLast5, setAccountLast5] = useState("");

  const submitMutation = trpc.donations.submit.useMutation({
    onSuccess: () => {
      toast.success("捐款資料已送出，感謝您的愛心！");
      onClose();
      setDonors([{ name: "" }]);
      setPhone("");
      setAmount("");
      setAccountLast5("");
    },
    onError: (err) => toast.error(err.message || "送出失敗，請稍後再試"),
  });

  const addDonor = () => setDonors(d => [...d, { name: "" }]);
  const removeDonor = (idx: number) => setDonors(d => d.filter((_, i) => i !== idx));
  const updateDonor = (idx: number, val: string) =>
    setDonors(d => d.map((item, i) => i === idx ? { name: val } : item));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const donorNames = donors.map(d => d.name.trim()).filter(Boolean);
    if (donorNames.length === 0) { toast.error("請填寫捐款人姓名"); return; }
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) { toast.error("請填寫有效的捐款金額"); return; }
    if (accountLast5 && accountLast5.length !== 5) { toast.error("匯款帳號末五碼需為 5 位數字"); return; }
    submitMutation.mutate({
      projectId,
      donorName: donorNames.join("、"),
      phone: phone || undefined,
      amount,
      accountLast5: accountLast5 || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-primary" /> 我要捐款
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {projectTitle}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Donor Names */}
          <div>
            <Label className="mb-2 block">捐款人姓名 <span className="text-destructive">*</span></Label>
            {donors.map((donor, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <Input
                  value={donor.name}
                  onChange={e => updateDonor(idx, e.target.value)}
                  placeholder={`捐款人 ${idx + 1}`}
                  required={idx === 0}
                />
                {idx > 0 && (
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeDonor(idx)}>
                    <Minus className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addDonor} className="gap-1">
              <Plus className="w-3 h-3" /> 新增捐款人
            </Button>
          </div>

          <div>
            <Label htmlFor="phone" className="mb-1 block">聯絡電話</Label>
            <Input id="phone" value={phone} onChange={e => setPhone(e.target.value)} placeholder="請填寫聯絡電話" />
          </div>

          <div>
            <Label htmlFor="amount" className="mb-1 block">捐款金額（新台幣）<span className="text-destructive">*</span></Label>
            <Input id="amount" type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="請填寫捐款金額" required />
          </div>

          <div>
            <Label htmlFor="accountLast5" className="mb-1 block">匯款帳號末五碼</Label>
            <Input
              id="accountLast5"
              value={accountLast5}
              onChange={e => setAccountLast5(e.target.value.replace(/\D/g, "").slice(0, 5))}
              placeholder="請填寫匯款帳號末五碼"
              maxLength={5}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>取消</Button>
            <Button type="submit" className="flex-1 gap-2" disabled={submitMutation.isPending}>
              <Heart className="w-4 h-4" />
              {submitMutation.isPending ? "送出中..." : "確認捐款"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Project Card ─────────────────────────────────────────────────────────────

function ProjectCard({ project, onDonate }: { project: { id: number; title: string; description: string | null; imageUrl: string | null; targetAmount: string; collectedAmount: string; status: string; endDate: Date | null }; onDonate: (id: number, title: string) => void }) {
  const percent = Math.min(
    Math.round((parseFloat(project.collectedAmount) / parseFloat(project.targetAmount)) * 100),
    100
  );
  const formatAmount = (a: string) => Number(a).toLocaleString("zh-TW");

  return (
    <Card className="h-full flex flex-col hover:shadow-md transition-shadow overflow-hidden">
      <Link href={`/fundraising/${project.id}`}>
        {project.imageUrl ? (
          <div className="aspect-video overflow-hidden">
            <img src={project.imageUrl} alt={project.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
          </div>
        ) : (
          <div className="aspect-video bg-gradient-to-br from-primary/10 to-accent flex items-center justify-center">
            <Heart className="w-12 h-12 text-primary/30" />
          </div>
        )}
      </Link>
      <CardContent className="p-5 flex flex-col flex-1">
        <Badge className={`mb-3 w-fit ${project.status === "active" ? "bg-green-100 text-green-700 border-green-200" : "bg-gray-100 text-gray-600 border-gray-200"}`}>
          {project.status === "active" ? "進行中" : "已結案"}
        </Badge>
        <Link href={`/fundraising/${project.id}`}>
          <h3 className="font-semibold text-foreground mb-2 hover:text-primary transition-colors line-clamp-2">{project.title}</h3>
        </Link>
        {project.description && (
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2 flex-1">
            {project.description.replace(/<[^>]+>/g, "").slice(0, 80)}...
          </p>
        )}
        <div className="space-y-2 mt-auto">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>已募得 NT$ {formatAmount(project.collectedAmount)}</span>
            <span className="font-semibold text-primary">{percent}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${percent}%` }} />
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Target className="w-3 h-3" /> 目標 NT$ {formatAmount(project.targetAmount)}
          </div>
          {project.endDate && (
            <div className="text-xs text-muted-foreground">
              截止日期：{new Date(project.endDate).toLocaleDateString("zh-TW")}
            </div>
          )}
          {project.status === "active" && (
            <Button
              className="w-full mt-2 gap-2"
              onClick={() => onDonate(project.id, project.title)}
            >
              <Heart className="w-4 h-4" /> 我要捐款
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Fundraising List ─────────────────────────────────────────────────────────

export default function FundraisingList() {
  const { data: activeProjects = [], isLoading: loadingActive } = trpc.fundraising.listActive.useQuery();
  const { data: closedProjects = [], isLoading: loadingClosed } = trpc.fundraising.listClosed.useQuery();
  const [donateTarget, setDonateTarget] = useState<{ id: number; title: string } | null>(null);

  const handleDonate = (id: number, title: string) => setDonateTarget({ id, title });

  return (
    <FrontLayout>
      <div className="bg-gradient-to-br from-primary/10 via-accent/30 to-secondary/20 py-12">
        <div className="container text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">最新募款專案</h1>
          <div className="w-16 h-1 bg-primary rounded-full mx-auto" />
        </div>
      </div>

      <section className="py-12">
        <div className="container">
          <Tabs defaultValue="active">
            <TabsList className="mb-8">
              <TabsTrigger value="active">進行中專案 ({activeProjects.length})</TabsTrigger>
              <TabsTrigger value="closed">已結案專案 ({closedProjects.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="active">
              {loadingActive ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i}><CardContent className="p-4 space-y-3"><Skeleton className="aspect-video w-full" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /></CardContent></Card>
                  ))}
                </div>
              ) : activeProjects.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                  <Heart className="w-12 h-12 mx-auto mb-4 opacity-40" />
                  <p>目前尚無進行中的募款專案</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {activeProjects.map(p => <ProjectCard key={p.id} project={p} onDonate={handleDonate} />)}
                </div>
              )}
            </TabsContent>

            <TabsContent value="closed">
              {loadingClosed ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Card key={i}><CardContent className="p-4 space-y-3"><Skeleton className="aspect-video w-full" /><Skeleton className="h-5 w-3/4" /></CardContent></Card>
                  ))}
                </div>
              ) : closedProjects.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground">
                  <p>目前尚無已結案的募款專案</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {closedProjects.map(p => <ProjectCard key={p.id} project={p} onDonate={handleDonate} />)}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {donateTarget && (
        <DonationForm
          projectId={donateTarget.id}
          projectTitle={donateTarget.title}
          open={!!donateTarget}
          onClose={() => setDonateTarget(null)}
        />
      )}
    </FrontLayout>
  );
}

// ─── Project Detail ───────────────────────────────────────────────────────────

export function FundraisingDetail({ id }: { id: number }) {
  const { data: project, isLoading } = trpc.fundraising.getById.useQuery({ id });
  const [donateOpen, setDonateOpen] = useState(false);

  if (isLoading) return <FrontLayout><div className="container py-12"><Skeleton className="h-64 w-full" /></div></FrontLayout>;
  if (!project) return <FrontLayout><div className="container py-12 text-center text-muted-foreground">找不到此專案</div></FrontLayout>;

  const percent = Math.min(
    Math.round((parseFloat(project.collectedAmount) / parseFloat(project.targetAmount)) * 100),
    100
  );
  const formatAmount = (a: string) => Number(a).toLocaleString("zh-TW");

  return (
    <FrontLayout>
      <div className="py-12">
        <div className="container max-w-3xl mx-auto">
          <Link href="/fundraising">
            <Button variant="ghost" size="sm" className="mb-6 gap-2">
              <ArrowLeft className="w-4 h-4" /> 返回列表
            </Button>
          </Link>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            {project.imageUrl && (
              <img src={project.imageUrl} alt={project.title} className="w-full h-64 object-cover" />
            )}
            <div className="p-6 md:p-8">
              <Badge className={`mb-4 ${project.status === "active" ? "bg-green-100 text-green-700 border-green-200" : "bg-gray-100 text-gray-600"}`}>
                {project.status === "active" ? "進行中" : "已結案"}
              </Badge>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-6">{project.title}</h1>

              {/* Progress */}
              <div className="bg-secondary/30 rounded-xl p-5 mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">已募得</span>
                  <span className="font-bold text-primary text-lg">NT$ {formatAmount(project.collectedAmount)}</span>
                </div>
                <div className="w-full bg-muted rounded-full h-3 overflow-hidden mb-2">
                  <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${percent}%` }} />
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><Target className="w-3 h-3" /> 目標 NT$ {formatAmount(project.targetAmount)}</span>
                  <span className="font-semibold">{percent}%</span>
                </div>
                {project.endDate && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    截止日期：{new Date(project.endDate).toLocaleDateString("zh-TW")}
                  </div>
                )}
              </div>

              {project.description && (
                <div
                  className="prose max-w-none text-foreground leading-relaxed mb-8
                    [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-primary [&_h2]:mb-3
                    [&_p]:mb-4 [&_p]:leading-relaxed
                    [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
                    [&_img]:rounded-lg [&_img]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: project.description }}
                />
              )}

              {project.status === "active" && (
                <Button size="lg" className="w-full gap-2" onClick={() => setDonateOpen(true)}>
                  <Heart className="w-5 h-5" /> 我要捐款
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {donateOpen && (
        <DonationForm
          projectId={project.id}
          projectTitle={project.title}
          open={donateOpen}
          onClose={() => setDonateOpen(false)}
        />
      )}
    </FrontLayout>
  );
}
