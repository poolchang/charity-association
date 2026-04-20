import { useState, useEffect } from "react";
import { Upload, Save, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

export default function AdminConfig() {
  const { data: configs = [], refetch } = trpc.config.getAll.useQuery();
  const utils = trpc.useUtils();

  const getConfig = (key: string) => configs.find(c => c.key === key)?.value || "";

  const [basic, setBasic] = useState({ siteName: "", fbUrl: "", phone: "", email: "", address: "", copyright: "" });
  const [seo, setSeo] = useState({ seoKeywords: "", seoDescription: "" });
  const [logo, setLogo] = useState({ logoUrl: "", logoWidth: "180", logoHeight: "60" });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");

  useEffect(() => {
    if (configs.length > 0) {
      setBasic({
        siteName: getConfig("siteName"),
        fbUrl: getConfig("fbUrl"),
        phone: getConfig("phone"),
        email: getConfig("email"),
        address: getConfig("address"),
        copyright: getConfig("copyright"),
      });
      setSeo({ seoKeywords: getConfig("seoKeywords"), seoDescription: getConfig("seoDescription") });
      setLogo({ logoUrl: getConfig("logoUrl"), logoWidth: getConfig("logoWidth") || "180", logoHeight: getConfig("logoHeight") || "60" });
      if (getConfig("logoUrl")) setLogoPreview(getConfig("logoUrl"));
    }
  }, [configs]);

  const setManyMutation = trpc.config.setMany.useMutation({
    onSuccess: () => { toast.success("設定已儲存"); utils.config.getAll.invalidate(); },
    onError: () => toast.error("儲存失敗"),
  });

  const uploadLogoMutation = trpc.config.uploadLogo.useMutation({
    onSuccess: (data) => {
      toast.success("Logo 已上傳");
      setLogoPreview(data.url);
      utils.config.getAll.invalidate();
    },
    onError: () => toast.error("上傳失敗"),
  });

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    const url = URL.createObjectURL(file);
    setLogoPreview(url);
  };

  const handleLogoUpload = async () => {
    if (!logoFile) { toast.error("請先選擇圖片"); return; }
    const base64 = await fileToBase64(logoFile);
    uploadLogoMutation.mutate({ base64, mimeType: logoFile.type, width: logo.logoWidth, height: logo.logoHeight });
  };

  const handleSaveBasic = () => {
    setManyMutation.mutate(Object.entries(basic).map(([key, value]) => ({ key, value })));
  };

  const handleSaveSeo = () => {
    setManyMutation.mutate(Object.entries(seo).map(([key, value]) => ({ key, value })));
  };

  // Banner management
  const { data: banners = [], refetch: refetchBanners } = trpc.banners.listAll.useQuery();
  const createBannerMutation = trpc.banners.create.useMutation({
    onSuccess: () => { toast.success("Banner 已新增"); refetchBanners(); },
    onError: () => toast.error("上傳失敗"),
  });
  const deleteBannerMutation = trpc.banners.delete.useMutation({
    onSuccess: () => { toast.success("已刪除"); refetchBanners(); },
  });

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await fileToBase64(file);
    createBannerMutation.mutate({ base64, mimeType: file.type });
    e.target.value = "";
  };

  return (
    <AdminLayout title="系統配置">
      <Tabs defaultValue="basic">
        <TabsList className="mb-6">
          <TabsTrigger value="basic">基本資訊</TabsTrigger>
          <TabsTrigger value="logo">Logo 設定</TabsTrigger>
          <TabsTrigger value="banner">輪播大圖</TabsTrigger>
          <TabsTrigger value="seo">SEO 設定</TabsTrigger>
        </TabsList>

        {/* Basic Info */}
        <TabsContent value="basic">
          <Card>
            <CardHeader><CardTitle>協會基本資訊</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="mb-1 block">協會名稱</Label>
                  <Input value={basic.siteName} onChange={e => setBasic(b => ({ ...b, siteName: e.target.value }))} />
                </div>
                <div>
                  <Label className="mb-1 block">Facebook 網址</Label>
                  <Input value={basic.fbUrl} onChange={e => setBasic(b => ({ ...b, fbUrl: e.target.value }))} placeholder="https://www.facebook.com/..." />
                </div>
                <div>
                  <Label className="mb-1 block">聯絡電話</Label>
                  <Input value={basic.phone} onChange={e => setBasic(b => ({ ...b, phone: e.target.value }))} />
                </div>
                <div>
                  <Label className="mb-1 block">Email</Label>
                  <Input type="email" value={basic.email} onChange={e => setBasic(b => ({ ...b, email: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label className="mb-1 block">地址</Label>
                <Input value={basic.address} onChange={e => setBasic(b => ({ ...b, address: e.target.value }))} />
              </div>
              <div>
                <Label className="mb-1 block">版權聲明</Label>
                <Input value={basic.copyright} onChange={e => setBasic(b => ({ ...b, copyright: e.target.value }))} />
              </div>
              <Button onClick={handleSaveBasic} disabled={setManyMutation.isPending} className="gap-2">
                <Save className="w-4 h-4" /> 儲存設定
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Logo */}
        <TabsContent value="logo">
          <Card>
            <CardHeader><CardTitle>Logo 設定</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-40 h-20 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/30 overflow-hidden">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo" style={{ width: `${logo.logoWidth}px`, height: `${logo.logoHeight}px`, objectFit: "contain" }} />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <Label htmlFor="logoFile" className="cursor-pointer">
                    <div className="flex items-center gap-2 px-4 py-2 border rounded-lg hover:bg-muted transition-colors text-sm">
                      <Upload className="w-4 h-4" /> 選擇圖片
                    </div>
                  </Label>
                  <input id="logoFile" type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="mb-1 block">寬度 (px)</Label>
                  <Input type="number" value={logo.logoWidth} onChange={e => setLogo(l => ({ ...l, logoWidth: e.target.value }))} />
                </div>
                <div>
                  <Label className="mb-1 block">高度 (px)</Label>
                  <Input type="number" value={logo.logoHeight} onChange={e => setLogo(l => ({ ...l, logoHeight: e.target.value }))} />
                </div>
              </div>
              <Button onClick={handleLogoUpload} disabled={uploadLogoMutation.isPending || !logoFile} className="gap-2">
                <Upload className="w-4 h-4" />
                {uploadLogoMutation.isPending ? "上傳中..." : "上傳 Logo"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Banner */}
        <TabsContent value="banner">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>輪播大圖管理</CardTitle>
              <Label htmlFor="bannerUpload" className="cursor-pointer">
                <div className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90 transition-colors">
                  <Upload className="w-4 h-4" /> 上傳圖片
                </div>
              </Label>
              <input id="bannerUpload" type="file" accept="image/*" className="hidden" onChange={handleBannerUpload} />
            </CardHeader>
            <CardContent>
              {banners.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p>尚無輪播圖片，請上傳</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {banners.map(banner => (
                    <div key={banner.id} className="relative group rounded-lg overflow-hidden border">
                      <img src={banner.imageUrl} alt={banner.altText || ""} className="w-full aspect-video object-cover" />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                        <Button
                          variant="destructive"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => deleteBannerMutation.mutate({ id: banner.id })}
                        >
                          刪除
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* SEO */}
        <TabsContent value="seo">
          <Card>
            <CardHeader><CardTitle>SEO 設定</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="mb-1 block">關鍵字 (Keywords)</Label>
                <Input value={seo.seoKeywords} onChange={e => setSeo(s => ({ ...s, seoKeywords: e.target.value }))} placeholder="慈善,公益,捐款,協會" />
                <p className="text-xs text-muted-foreground mt-1">多個關鍵字請用逗號分隔</p>
              </div>
              <div>
                <Label className="mb-1 block">網站描述 (Description)</Label>
                <Textarea value={seo.seoDescription} onChange={e => setSeo(s => ({ ...s, seoDescription: e.target.value }))} rows={3} placeholder="網站描述..." />
              </div>
              <Button onClick={handleSaveSeo} disabled={setManyMutation.isPending} className="gap-2">
                <Save className="w-4 h-4" /> 儲存設定
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
}
