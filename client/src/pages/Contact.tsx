import { useState } from "react";
import { Phone, Mail, MapPin, Facebook, Send, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { FrontLayout } from "@/components/FrontLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Contact() {
  const { data: categories = [] } = trpc.contact.listCategories.useQuery();
  const { data: configs } = trpc.config.getAll.useQuery();

  const getConfig = (key: string) => configs?.find(c => c.key === key)?.value || "";

  const [form, setForm] = useState({
    categoryId: "",
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = trpc.contact.submit.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setForm({ categoryId: "", name: "", phone: "", email: "", message: "" });
      setAgreed(false);
    },
    onError: (err) => toast.error(err.message || "送出失敗，請稍後再試"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) { toast.error("請勾選個人資料保護聲明"); return; }
    if (!form.name.trim()) { toast.error("請填寫姓名"); return; }
    if (!form.message.trim()) { toast.error("請填寫留言內容"); return; }

    const selectedCat = categories.find(c => c.id.toString() === form.categoryId);
    submitMutation.mutate({
      categoryId: selectedCat?.id,
      categoryName: selectedCat?.name,
      name: form.name,
      phone: form.phone || undefined,
      email: form.email || undefined,
      message: form.message,
    });
  };

  const phone = getConfig("phone");
  const email = getConfig("email");
  const address = getConfig("address");
  const fbUrl = getConfig("fbUrl");
  const siteName = getConfig("siteName") || "中華唯心慈善關懷協會";

  if (submitted) {
    return (
      <FrontLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center px-6">
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-3">訊息已送出！</h2>
            <p className="text-muted-foreground mb-6">感謝您的聯繫，我們將盡快與您回覆。</p>
            <Button onClick={() => setSubmitted(false)}>再次填寫</Button>
          </div>
        </div>
      </FrontLayout>
    );
  }

  return (
    <FrontLayout>
      <div className="bg-gradient-to-br from-primary/10 via-accent/30 to-secondary/20 py-12">
        <div className="container text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">聯絡我們</h1>
          <div className="w-16 h-1 bg-primary rounded-full mx-auto" />
        </div>
      </div>

      <section className="py-12">
        <div className="container max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Contact Info */}
            <div className="lg:col-span-2">
              <div className="bg-primary text-primary-foreground rounded-xl p-6 h-full">
                <h2 className="text-xl font-bold mb-6">{siteName}</h2>
                <div className="space-y-5">
                  {phone && (
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs opacity-70 mb-0.5">電話</div>
                        <div className="font-medium">{phone}</div>
                      </div>
                    </div>
                  )}
                  {email && (
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs opacity-70 mb-0.5">Email</div>
                        <a href={`mailto:${email}`} className="font-medium hover:opacity-80">{email}</a>
                      </div>
                    </div>
                  )}
                  {address && (
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs opacity-70 mb-0.5">地址</div>
                        <div className="font-medium">{address}</div>
                      </div>
                    </div>
                  )}
                  {fbUrl && fbUrl !== "#" && (
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                        <Facebook className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs opacity-70 mb-0.5">Facebook</div>
                        <a href={fbUrl} target="_blank" rel="noopener noreferrer" className="font-medium hover:opacity-80">
                          粉絲專頁
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-3">
              <div className="bg-white rounded-xl shadow-sm p-6 md:p-8">
                <h2 className="text-xl font-bold text-foreground mb-6">填寫聯絡表單</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Category */}
                  {categories.length > 0 && (
                    <div>
                      <Label className="mb-1 block">聯絡事項</Label>
                      <Select value={form.categoryId} onValueChange={v => setForm(f => ({ ...f, categoryId: v }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="請選擇聯絡事項" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(cat => (
                            <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name" className="mb-1 block">姓名 <span className="text-destructive">*</span></Label>
                      <Input id="name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="請填寫姓名" required />
                    </div>
                    <div>
                      <Label htmlFor="phone" className="mb-1 block">電話</Label>
                      <Input id="phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="請填寫聯絡電話" />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email" className="mb-1 block">Email</Label>
                    <Input id="email" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="請填寫 Email" />
                  </div>

                  <div>
                    <Label htmlFor="message" className="mb-1 block">留言內容 <span className="text-destructive">*</span></Label>
                    <Textarea
                      id="message"
                      value={form.message}
                      onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                      placeholder="請填寫您的留言..."
                      rows={5}
                      required
                    />
                  </div>

                  {/* Privacy Agreement */}
                  <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                    <Checkbox
                      id="privacy"
                      checked={agreed}
                      onCheckedChange={v => setAgreed(!!v)}
                      className="mt-0.5"
                    />
                    <Label htmlFor="privacy" className="text-sm leading-relaxed cursor-pointer">
                      我已閱讀並同意
                      <span className="text-primary font-medium">《個人資料保護聲明》</span>。
                      本協會依個人資料保護法之規定，蒐集您所填寫的個人資料，僅用於回覆您的詢問及相關業務聯繫，不會作其他用途。
                    </Label>
                  </div>

                  <Button type="submit" className="w-full gap-2" disabled={submitMutation.isPending || !agreed}>
                    <Send className="w-4 h-4" />
                    {submitMutation.isPending ? "送出中..." : "送出訊息"}
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </FrontLayout>
  );
}
