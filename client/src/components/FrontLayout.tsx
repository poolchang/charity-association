import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, Facebook, Phone, Mail, MapPin, Heart } from "lucide-react";
import { trpc } from "@/lib/trpc";

const navItems = [
  { label: "首頁", href: "/" },
  { label: "關於協會", href: "/about" },
  { label: "活動與消息", href: "/news" },
  { label: "募款專案", href: "/fundraising" },
  { label: "聯絡我們", href: "/contact" },
];

export function FrontLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [location] = useLocation();

  const { data: configs } = trpc.config.getAll.useQuery();

  const getConfig = (key: string) => configs?.find(c => c.key === key)?.value || "";

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  const logoUrl = getConfig("logoUrl");
  const logoWidth = getConfig("logoWidth") || "180";
  const logoHeight = getConfig("logoHeight") || "60";
  const siteName = getConfig("siteName") || "中華唯心慈善關懷協會";
  const fbUrl = getConfig("fbUrl") || "#";
  const phone = getConfig("phone") || "";
  const email = getConfig("email") || "";
  const address = getConfig("address") || "";
  const copyright = getConfig("copyright") || `© ${new Date().getFullYear()} ${siteName} 版權所有`;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-white/95 backdrop-blur-sm shadow-md"
            : "bg-white shadow-sm"
        }`}
      >
        <div className="container max-w-6xl">
          <div className="flex items-center justify-between min-h-24 md:min-h-28">
            {/* Logo & Organization Name */}
            <Link href="/" className="flex items-center gap-3 group flex-shrink-0">
              {logoUrl ? (
                <div className="flex items-center gap-3">
                  <img
                    src={logoUrl}
                    alt={siteName}
                    style={{ width: `${logoWidth}px`, height: `${logoHeight}px`, objectFit: "contain" }}
                    className="transition-opacity group-hover:opacity-80"
                  />
                  <div className="hidden sm:flex flex-col">
                    <div className="text-sm font-bold text-primary leading-tight">社團法人</div>
                    <div className="text-sm font-bold text-primary leading-tight">中華唯心慈善關懷協會</div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                    <Heart className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <div className="hidden sm:block">
                    <div className="text-sm font-bold text-primary leading-tight">社團法人</div>
                    <div className="text-sm font-bold text-primary leading-tight">中華唯心慈善關懷協會</div>
                  </div>
                </div>
              )}
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    location === item.href
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-accent"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="選單"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <div className="md:hidden border-t bg-white">
            <nav className="container py-3 flex flex-col gap-1">
              {navItems.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    location === item.href
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-accent"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-foreground text-background mt-auto">
        <div className="container py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* 協會資訊 */}
            <div>
              <h3 className="text-lg font-bold mb-4 text-primary-foreground">{siteName}</h3>
              <p className="text-sm opacity-80 leading-relaxed">
                致力於推動公益慈善事業，關懷社會弱勢族群，傳遞愛與希望。
              </p>
            </div>

            {/* 聯絡資訊 */}
            <div>
              <h4 className="font-semibold mb-4 text-primary-foreground">聯絡資訊</h4>
              <div className="space-y-2 text-sm opacity-80">
                {phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>{phone}</span>
                  </div>
                )}
                {email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 shrink-0" />
                    <a href={`mailto:${email}`} className="hover:opacity-100 transition-opacity">{email}</a>
                  </div>
                )}
                {address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{address}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 社群連結 */}
            <div>
              <h4 className="font-semibold mb-4 text-primary-foreground">關注我們</h4>
              {fbUrl && fbUrl !== "#" && (
                <a
                  href={fbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                  Facebook 粉絲專頁
                </a>
              )}
            </div>
          </div>

          <div className="border-t border-white/20 mt-8 pt-6 text-center text-xs opacity-60">
            {copyright}
          </div>
        </div>
      </footer>
    </div>
  );
}
