import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

// Front-end pages
import Home from "./pages/Home";
import About from "./pages/About";
import NewsList, { NewsDetail } from "./pages/News";
import FundraisingList, { FundraisingDetail } from "./pages/Fundraising";
import Contact from "./pages/Contact";

// Admin pages
import AdminLogin from "./pages/admin/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminConfig from "./pages/admin/Config";
import AdminAbout from "./pages/admin/About";
import AdminNews from "./pages/admin/News";
import AdminNewsEdit from "./pages/admin/NewsEdit";
import AdminFundraising from "./pages/admin/Fundraising";
import AdminFundraisingEdit from "./pages/admin/FundraisingEdit";
import AdminDonations from "./pages/admin/Donations";
import AdminContact from "./pages/admin/Contact";
import AdminUsers from "./pages/admin/Users";

function NewsDetailWrapper({ params }: { params: { id: string } }) {
  return <NewsDetail id={parseInt(params.id)} />;
}

function FundraisingDetailWrapper({ params }: { params: { id: string } }) {
  return <FundraisingDetail id={parseInt(params.id)} />;
}

function Router() {
  return (
    <Switch>
      {/* Front-end */}
      <Route path="/" component={Home} />
      <Route path="/about" component={About} />
      <Route path="/news" component={NewsList} />
      <Route path="/news/:id" component={NewsDetailWrapper} />
      <Route path="/fundraising" component={FundraisingList} />
      <Route path="/fundraising/:id" component={FundraisingDetailWrapper} />
      <Route path="/contact" component={Contact} />

      {/* Admin */}
      <Route path="/admin" component={AdminLogin} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/dashboard" component={AdminDashboard} />
      <Route path="/admin/config" component={AdminConfig} />
      <Route path="/admin/about" component={AdminAbout} />
      <Route path="/admin/news" component={AdminNews} />
      <Route path="/admin/news/new" component={AdminNewsEdit} />
      <Route path="/admin/news/:id/edit" component={AdminNewsEdit} />
      <Route path="/admin/fundraising" component={AdminFundraising} />
      <Route path="/admin/fundraising/new" component={AdminFundraisingEdit} />
      <Route path="/admin/fundraising/:id/edit" component={AdminFundraisingEdit} />
      <Route path="/admin/donations" component={AdminDonations} />
      <Route path="/admin/contact" component={AdminContact} />
      <Route path="/admin/users" component={AdminUsers} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
