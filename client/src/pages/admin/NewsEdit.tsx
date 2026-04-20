import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, Upload, X, Plus, Trash2, Save } from "lucide-react";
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
    const ta = document.getElementById("news-editor-ta") as HTMLTextAreaElement;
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
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag('<a href="">', "</a>")}>Link</button>
        <div className="ml-auto">
          <button type="button" className={`px-3 py-1 text-sm border rounded ${preview ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`} onClick={() => setPreview(!preview)}>
            {preview ? "編輯" : "預覽"}
          </button>
        </div>
      </div>
      {preview ? (
        <div className="min-h-[250px] p-4 prose max-w-none text-sm [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-primary [&_h2]:mb-2 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5" dangerouslySetInnerHTML={{ __html: value }} />
      ) : (
        <textarea id="news-editor-ta" value={value} onChange={e => onChange(e.target.value)} className="w-full min-h-[250px] p-3 text-sm font-mono bg-white resize-y outline-none" placeholder="請輸入 HTML 內容..." />
      )}
    </div>
  );
}

export default function AdminNewsEdit({ params }: { params?: { id?: string } }) {
  const [, navigate] = useLocation();
  const newsId = params?.id ? parseInt(params.id) : undefined;
  const isEdit = !!newsId;

  const { data: existing } = trpc.news.getById.useQuery({ id: newsId! }, { enabled: isEdit });
  const utils = trpc.useUtils();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [publishedAt, setPublishedAt] = useState(new Date().toISOString().split("T")[0]);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [attachFile, setAttachFile] = useState<File | null>(null);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setContent(existing.content || "");
      setIsPublished(existing.isPublished);
      setPublishedAt(new Date(existing.publishedAt).toISOString().split("T")[0]);
      if (existing.thumbnailUrl) setThumbPreview(existing.thumbnailUrl);
    }
  }, [existing]);

  const createMutation = trpc.news.create.useMutation({
    onSuccess: async (data, variables) => {
      toast.success("消息已建立");
      // Upload photos and attachment if any
      const newsId = (data as { result?: { insertId?: number } })?.result?.insertId;
      if (newsId) {
        for (let i = 0; i < photoFiles.length; i++) {
          const base64 = await fileToBase64(photoFiles[i]);
          await addPhotoMutation.mutateAsync({ newsId, photoBase64: base64, photoMimeType: photoFiles[i].type, sortOrder: i + 1 });
        }
        if (attachFile) {
          const base64 = await fileToBase64(attachFile);
          await addAttachMutation.mutateAsync({ newsId, fileName: attachFile.name, fileBase64: base64, mimeType: attachFile.type, fileSize: attachFile.size });
        }
      }
      utils.news.listAll.invalidate();
      navigate("/admin/news");
    },
    onError: e => toast.error(e.message),
  });

  const updateMutation = trpc.news.update.useMutation({
    onSuccess: async () => {
      if (newsId) {
        for (let i = 0; i < photoFiles.length; i++) {
          const base64 = await fileToBase64(photoFiles[i]);
          await addPhotoMutation.mutateAsync({ newsId, photoBase64: base64, photoMimeType: photoFiles[i].type, sortOrder: (existing?.photos?.length || 0) + i + 1 });
        }
        if (attachFile) {
          const base64 = await fileToBase64(attachFile);
          await addAttachMutation.mutateAsync({ newsId, fileName: attachFile.name, fileBase64: base64, mimeType: attachFile.type, fileSize: attachFile.size });
        }
      }
      toast.success("消息已更新");
      utils.news.listAll.invalidate();
      navigate("/admin/news");
    },
    onError: e => toast.error(e.message),
  });

  const addPhotoMutation = trpc.news.addPhoto.useMutation();
  const addAttachMutation = trpc.news.addAttachment.useMutation();
  const deletePhotoMutation = trpc.news.deletePhoto.useMutation({ onSuccess: () => utils.news.getById.invalidate({ id: newsId! }) });
  const deleteAttachMutation = trpc.news.deleteAttachment.useMutation({ onSuccess: () => utils.news.getById.invalidate({ id: newsId! }) });

  const handleThumbChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbFile(file);
    setThumbPreview(URL.createObjectURL(file));
  };

  const handlePhotoAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const remaining = 3 - (existing?.photos?.length || 0) - photoFiles.length;
    setPhotoFiles(prev => [...prev, ...files.slice(0, remaining)]);
    e.target.value = "";
  };

  const handleAttachChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("檔案大小不能超過 10MB"); return; }
    setAttachFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error("請填寫主旨"); return; }
    let thumbBase64: string | undefined;
    let thumbMimeType: string | undefined;
    if (thumbFile) {
      thumbBase64 = await fileToBase64(thumbFile);
      thumbMimeType = thumbFile.type;
    }
    if (isEdit && newsId) {
      updateMutation.mutate({ id: newsId, title, content, isPublished, publishedAt, thumbnailBase64: thumbBase64, thumbnailMimeType: thumbMimeType });
    } else {
      createMutation.mutate({ title, content, isPublished, publishedAt, thumbnailBase64: thumbBase64, thumbnailMimeType: thumbMimeType });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const totalPhotos = (existing?.photos?.length || 0) + photoFiles.length;

  return (
    <AdminLayout title={isEdit ? "編輯消息" : "新增消息"}>
      <div className="mb-4">
        <Button variant="ghost" size="sm" className="gap-2" onClick={() => navigate("/admin/news")}>
          <ArrowLeft className="w-4 h-4" /> 返回列表
        </Button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>基本資訊</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="mb-1 block">主旨 *</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="請填寫活動主旨" required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1 block">發佈日期</Label>
                <Input type="date" value={publishedAt} onChange={e => setPublishedAt(e.target.value)} />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch checked={isPublished} onCheckedChange={setIsPublished} />
                <Label>{isPublished ? "已發佈" : "草稿"}</Label>
              </div>
            </div>
            <div>
              <Label className="mb-1 block">縮圖</Label>
              <div className="flex items-center gap-4">
                {thumbPreview && <img src={thumbPreview} alt="" className="w-24 h-16 object-cover rounded border" />}
                <Label htmlFor="thumbFile" className="cursor-pointer">
                  <div className="flex items-center gap-2 px-3 py-2 border rounded-lg hover:bg-muted text-sm"><Upload className="w-4 h-4" /> 選擇縮圖</div>
                </Label>
                <input id="thumbFile" type="file" accept="image/*" className="hidden" onChange={handleThumbChange} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>詳細說明</CardTitle></CardHeader>
          <CardContent>
            <HtmlEditor value={content} onChange={setContent} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>活動照片（最多 3 張）</CardTitle>
            {totalPhotos < 3 && (
              <Label htmlFor="photoAdd" className="cursor-pointer">
                <div className="flex items-center gap-2 px-3 py-2 border rounded-lg hover:bg-muted text-sm"><Plus className="w-4 h-4" /> 新增照片</div>
              </Label>
            )}
            <input id="photoAdd" type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoAdd} />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {/* Existing photos */}
              {existing?.photos?.map(photo => (
                <div key={photo.id} className="relative group aspect-square rounded-lg overflow-hidden border">
                  <img src={photo.photoUrl} alt="" className="w-full h-full object-cover" />
                  <button type="button" className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => deletePhotoMutation.mutate({ id: photo.id })}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {/* New photos */}
              {photoFiles.map((file, idx) => (
                <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border">
                  <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
                  <button type="button" className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setPhotoFiles(prev => prev.filter((_, i) => i !== idx))}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            {totalPhotos === 0 && <p className="text-sm text-muted-foreground text-center py-4">尚未新增照片</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>相關檔案附件（限 10MB，支援 JPG/PDF/DOCX/PPTX）</CardTitle></CardHeader>
          <CardContent>
            {/* Existing attachments */}
            {existing?.attachments?.map(att => (
              <div key={att.id} className="flex items-center justify-between p-3 border rounded-lg mb-2">
                <span className="text-sm truncate">{att.fileName}</span>
                <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => deleteAttachMutation.mutate({ id: att.id })}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            {attachFile ? (
              <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                <span className="text-sm truncate">{attachFile.name}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => setAttachFile(null)}><X className="w-4 h-4" /></Button>
              </div>
            ) : (
              <Label htmlFor="attachFile" className="cursor-pointer">
                <div className="flex items-center gap-2 px-3 py-2 border-2 border-dashed rounded-lg hover:bg-muted text-sm text-muted-foreground justify-center">
                  <Upload className="w-4 h-4" /> 選擇附件檔案
                </div>
              </Label>
            )}
            <input id="attachFile" type="file" accept=".jpg,.jpeg,.pdf,.docx,.pptx" className="hidden" onChange={handleAttachChange} />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => navigate("/admin/news")}>取消</Button>
          <Button type="submit" disabled={isPending} className="gap-2">
            <Save className="w-4 h-4" /> {isPending ? "儲存中..." : "儲存"}
          </Button>
        </div>
      </form>
    </AdminLayout>
  );
}
