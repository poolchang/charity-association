import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Upload, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminLayout } from "@/components/AdminLayout";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function HtmlEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [preview, setPreview] = useState(false);
  const insertTag = (open: string, close: string) => {
    const ta = document.getElementById("proj-editor-ta") as HTMLTextAreaElement;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = value.slice(start, end);
    const newVal = value.slice(0, start) + open + selected + close + value.slice(end);
    onChange(newVal);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(start + open.length, start + open.length + selected.length); }, 0);
  };
  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="flex flex-wrap gap-1 p-2 border-b bg-muted/30">
        <button type="button" className="px-2 py-1 text-sm font-bold border rounded hover:bg-muted" onClick={() => insertTag("<strong>", "</strong>")}>B</button>
        <button type="button" className="px-2 py-1 text-sm italic border rounded hover:bg-muted" onClick={() => insertTag("<em>", "</em>")}>I</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag("<h2>", "</h2>")}>H2</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag("<h3>", "</h3>")}>H3</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag("<p>", "</p>")}>P</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag('<ul>\n  <li>', '</li>\n</ul>')}>UL</button>
        <div className="ml-auto">
          <button type="button" className={`px-3 py-1 text-sm border rounded ${preview ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`} onClick={() => setPreview(!preview)}>
            {preview ? "編輯" : "預覽"}
          </button>
        </div>
      </div>
      {preview ? (
        <div className="min-h-[250px] p-4 prose max-w-none text-sm [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-primary [&_h2]:mb-2 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5" dangerouslySetInnerHTML={{ __html: value }} />
      ) : (
        <textarea id="proj-editor-ta" value={value} onChange={e => onChange(e.target.value)} className="w-full min-h-[250px] p-3 text-sm font-mono bg-white resize-y outline-none" placeholder="請輸入專案說明（支援 HTML）..." />
      )}
    </div>
  );
}

export default function AdminFundraisingEdit({ params }: { params?: { id?: string } }) {
  const [, navigate] = useLocation();
  const projectId = params?.id ? parseInt(params.id) : undefined;
  const isEdit = !!projectId;

  const { data: existing } = trpc.fundraising.getById.useQuery({ id: projectId! }, { enabled: isEdit });
  const utils = trpc.useUtils();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setDescription(existing.description || "");
      setTargetAmount(existing.targetAmount);
      setEndDate(existing.endDate ? new Date(existing.endDate).toISOString().split("T")[0] : "");
      setIsPublished(existing.isPublished);
      if (existing.imageUrl) setImagePreview(existing.imageUrl);
    }
  }, [existing]);

  const createMutation = trpc.fundraising.create.useMutation({
    onSuccess: () => {
      toast.success("專案已建立");
      utils.fundraising.listAll.invalidate();
      navigate("/admin/fundraising");
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.fundraising.update.useMutation({
    onSuccess: () => {
      toast.success("專案已更新");
      utils.fundraising.listAll.invalidate();
      navigate("/admin/fundraising");
    },
    onError: e => toast.error(e.message),
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error("請填寫專案名稱"); return; }
    if (!targetAmount || isNaN(Number(targetAmount)) || Number(targetAmount) <= 0) { toast.error("請填寫有效的目標金額"); return; }
    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;
    if (imageFile) {
      imageBase64 = await fileToBase64(imageFile);
      imageMimeType = imageFile.type;
    }
    if (isEdit && projectId) {
      updateMutation.mutate({ id: projectId, title, description, targetAmount, endDate: endDate || null, isPublished, imageBase64, imageMimeType });
    } else {
      createMutation.mutate({ title, description, targetAmount, endDate: endDate || undefined, isPublished, imageBase64, imageMimeType });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <AdminLayout title={isEdit ? "編輯募款專案" : "新增募款專案"}>
      <div className="mb-4">
        <Button variant="ghost" size="sm" className="gap-2" onClick={() => navigate("/admin/fundraising")}>
          <ArrowLeft className="w-4 h-4" /> 返回列表
        </Button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>專案基本資訊</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="mb-1 block">專案名稱 *</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="請填寫募款專案名稱" required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="mb-1 block">目標金額（新台幣）*</Label>
                <Input type="number" min="1" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} placeholder="請填寫目標金額" required />
              </div>
              <div>
                <Label className="mb-1 block">結束日期</Label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={isPublished} onCheckedChange={setIsPublished} />
              <Label>{isPublished ? "已發佈" : "草稿"}</Label>
            </div>
            <div>
              <Label className="mb-1 block">專案封面圖</Label>
              <div className="flex items-center gap-4">
                {imagePreview && <img src={imagePreview} alt="" className="w-32 h-20 object-cover rounded border" />}
                <Label htmlFor="projImage" className="cursor-pointer">
                  <div className="flex items-center gap-2 px-3 py-2 border rounded-lg hover:bg-muted text-sm"><Upload className="w-4 h-4" /> 選擇圖片</div>
                </Label>
                <input id="projImage" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>專案說明（支援 500+ 字元）</CardTitle></CardHeader>
          <CardContent>
            <HtmlEditor value={description} onChange={setDescription} />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => navigate("/admin/fundraising")}>取消</Button>
          <Button type="submit" disabled={isPending} className="gap-2">
            <Save className="w-4 h-4" /> {isPending ? "儲存中..." : "儲存"}
          </Button>
        </div>
      </form>
    </AdminLayout>
  );
}
