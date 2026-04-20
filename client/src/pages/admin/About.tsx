import { useState, useEffect, useRef } from "react";
import { Plus, Trash2, GripVertical, Save, Upload, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

// Simple HTML Editor using textarea (CKEditor-like feel)
function HtmlEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [preview, setPreview] = useState(false);

  const insertTag = (open: string, close: string) => {
    const ta = document.getElementById("html-editor-ta") as HTMLTextAreaElement;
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
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 p-2 border-b bg-muted/30">
        <button type="button" className="px-2 py-1 text-sm font-bold border rounded hover:bg-muted" onClick={() => insertTag("<strong>", "</strong>")}>B</button>
        <button type="button" className="px-2 py-1 text-sm italic border rounded hover:bg-muted" onClick={() => insertTag("<em>", "</em>")}>I</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag("<u>", "</u>")}>U</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag("<h2>", "</h2>")}>H2</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag("<h3>", "</h3>")}>H3</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag("<p>", "</p>")}>P</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag('<ul>\n  <li>', '</li>\n</ul>')}>UL</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag('<a href="">', "</a>")}>Link</button>
        <button type="button" className="px-2 py-1 text-sm border rounded hover:bg-muted" onClick={() => insertTag('<img src="', '" />')}>Img</button>
        <div className="ml-auto">
          <button type="button" className={`px-3 py-1 text-sm border rounded ${preview ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`} onClick={() => setPreview(!preview)}>
            {preview ? "編輯" : "預覽"}
          </button>
        </div>
      </div>
      {preview ? (
        <div
          className="min-h-[300px] p-4 prose max-w-none text-sm
            [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-primary [&_h2]:mb-2
            [&_h3]:font-semibold [&_h3]:mb-2
            [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_img]:max-w-full [&_img]:rounded"
          dangerouslySetInnerHTML={{ __html: value }}
        />
      ) : (
        <textarea
          id="html-editor-ta"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full min-h-[300px] p-3 text-sm font-mono bg-white resize-y outline-none"
          placeholder="請輸入 HTML 內容..."
        />
      )}
    </div>
  );
}

// ─── Member Form ──────────────────────────────────────────────────────────────

interface MemberFormProps {
  member?: { id: number; title: string; name: string; photoUrl?: string | null };
  onClose: () => void;
  onSaved: () => void;
}

function MemberForm({ member, onClose, onSaved }: MemberFormProps) {
  const [title, setTitle] = useState(member?.title || "");
  const [name, setName] = useState(member?.name || "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState(member?.photoUrl || "");

  const createMutation = trpc.about.createMember.useMutation({ onSuccess: () => { toast.success("已新增"); onSaved(); }, onError: e => toast.error(e.message) });
  const updateMutation = trpc.about.updateMember.useMutation({ onSuccess: () => { toast.success("已更新"); onSaved(); }, onError: e => toast.error(e.message) });

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !name.trim()) { toast.error("請填寫職稱與姓名"); return; }
    let photoBase64: string | undefined;
    let photoMimeType: string | undefined;
    if (photoFile) {
      photoBase64 = await fileToBase64(photoFile);
      photoMimeType = photoFile.type;
    }
    if (member) {
      updateMutation.mutate({ id: member.id, title, name, photoBase64, photoMimeType });
    } else {
      createMutation.mutate({ title, name, photoBase64, photoMimeType });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label className="mb-1 block">職稱 *</Label>
        <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="如：理事長、監事" required />
      </div>
      <div>
        <Label className="mb-1 block">姓名 *</Label>
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="請填寫姓名" required />
      </div>
      <div>
        <Label className="mb-1 block">照片</Label>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full border-2 border-dashed flex items-center justify-center overflow-hidden bg-muted/30">
            {photoPreview ? <img src={photoPreview} alt="" className="w-full h-full object-cover" /> : <Users className="w-6 h-6 text-muted-foreground" />}
          </div>
          <Label htmlFor="memberPhoto" className="cursor-pointer">
            <div className="flex items-center gap-2 px-3 py-2 border rounded-lg hover:bg-muted text-sm"><Upload className="w-4 h-4" /> 選擇照片</div>
          </Label>
          <input id="memberPhoto" type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onClose}>取消</Button>
        <Button type="submit" className="flex-1" disabled={isPending}>{isPending ? "儲存中..." : "儲存"}</Button>
      </div>
    </form>
  );
}

// ─── About Admin ──────────────────────────────────────────────────────────────

export default function AdminAbout() {
  const utils = trpc.useUtils();
  const { data: content } = trpc.about.getContent.useQuery();
  const { data: members = [], refetch: refetchMembers } = trpc.about.getMembers.useQuery();
  const [htmlContent, setHtmlContent] = useState("");
  const [memberDialog, setMemberDialog] = useState<{ open: boolean; member?: typeof members[0] }>({ open: false });
  const [dragging, setDragging] = useState<number | null>(null);
  const [localMembers, setLocalMembers] = useState(members);

  useEffect(() => { if (content?.content) setHtmlContent(content.content); }, [content]);
  useEffect(() => { setLocalMembers(members); }, [members]);

  const saveContentMutation = trpc.about.updateContent.useMutation({
    onSuccess: () => { toast.success("內容已儲存"); utils.about.getContent.invalidate(); },
    onError: () => toast.error("儲存失敗"),
  });

  const deleteMemberMutation = trpc.about.deleteMember.useMutation({
    onSuccess: () => { toast.success("已刪除"); refetchMembers(); },
  });

  const reorderMutation = trpc.about.reorderMembers.useMutation({
    onSuccess: () => refetchMembers(),
  });

  // Drag-and-drop reorder
  const handleDragStart = (idx: number) => setDragging(idx);
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragging === null || dragging === idx) return;
    const newList = [...localMembers];
    const [removed] = newList.splice(dragging, 1);
    newList.splice(idx, 0, removed);
    setLocalMembers(newList);
    setDragging(idx);
  };
  const handleDragEnd = () => {
    setDragging(null);
    reorderMutation.mutate(localMembers.map((m, idx) => ({ id: m.id, sortOrder: idx + 1 })));
  };

  return (
    <AdminLayout title="關於協會管理">
      <Tabs defaultValue="content">
        <TabsList className="mb-6">
          <TabsTrigger value="content">協會介紹</TabsTrigger>
          <TabsTrigger value="members">理監事管理</TabsTrigger>
        </TabsList>

        {/* Content Editor */}
        <TabsContent value="content">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>協會介紹內容</CardTitle>
              <Button onClick={() => saveContentMutation.mutate({ content: htmlContent })} disabled={saveContentMutation.isPending} className="gap-2">
                <Save className="w-4 h-4" /> {saveContentMutation.isPending ? "儲存中..." : "儲存"}
              </Button>
            </CardHeader>
            <CardContent>
              <HtmlEditor value={htmlContent} onChange={setHtmlContent} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Members */}
        <TabsContent value="members">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>理監事成員管理</CardTitle>
              <Button onClick={() => setMemberDialog({ open: true })} className="gap-2">
                <Plus className="w-4 h-4" /> 新增成員
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">拖拽左側 ≡ 圖示可調整排序</p>
              {localMembers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p>尚無成員，請新增</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {localMembers.map((member, idx) => (
                    <div
                      key={member.id}
                      draggable
                      onDragStart={() => handleDragStart(idx)}
                      onDragOver={e => handleDragOver(e, idx)}
                      onDragEnd={handleDragEnd}
                      className={`flex items-center gap-3 p-3 rounded-lg border bg-white hover:shadow-sm transition-shadow ${dragging === idx ? "opacity-50" : ""}`}
                    >
                      <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab shrink-0" />
                      {member.photoUrl ? (
                        <img src={member.photoUrl} alt={member.name} className="w-10 h-10 rounded-full object-cover shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Users className="w-5 h-5 text-primary/50" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-primary font-medium">{member.title}</div>
                        <div className="font-medium text-sm">{member.name}</div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button variant="outline" size="sm" onClick={() => setMemberDialog({ open: true, member })}>編輯</Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => deleteMemberMutation.mutate({ id: member.id })}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Member Dialog */}
      <Dialog open={memberDialog.open} onOpenChange={open => !open && setMemberDialog({ open: false })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{memberDialog.member ? "編輯成員" : "新增成員"}</DialogTitle>
          </DialogHeader>
          <MemberForm
            member={memberDialog.member}
            onClose={() => setMemberDialog({ open: false })}
            onSaved={() => { setMemberDialog({ open: false }); refetchMembers(); }}
          />
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
