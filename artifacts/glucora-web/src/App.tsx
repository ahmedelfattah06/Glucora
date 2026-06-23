import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { queryClient } from "@/lib/queryClient";
import { getToken } from "@/lib/api";
import { getGetMeQueryKey, useGetMe } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import AuthPage from "@/pages/auth";
import DashboardPage from "@/pages/dashboard";
import GlucosePage from "@/pages/glucose";
import MedicationsPage from "@/pages/medications";
import JournalPage from "@/pages/journal";
import InsightsPage from "@/pages/insights";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const token = getToken();
  const { data: user, isLoading, isError } = useGetMe({ query: { queryKey: getGetMeQueryKey(), enabled: !!token, retry: false } });

  if (!token) return <Redirect to="/" />;
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (isError || !user) return <Redirect to="/" />;

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function AuthRoute() {
  const token = getToken();
  const { data: user, isLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey(), enabled: !!token, retry: false } });

  if (token && isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (token && user) return <Redirect to="/dashboard" />;

  return <AuthPage />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={AuthRoute} />
      <Route path="/dashboard"><ProtectedRoute component={DashboardPage} /></Route>
      <Route path="/glucose"><ProtectedRoute component={GlucosePage} /></Route>
      <Route path="/medications"><ProtectedRoute component={MedicationsPage} /></Route>
      <Route path="/journal"><ProtectedRoute component={JournalPage} /></Route>
      <Route path="/insights"><ProtectedRoute component={InsightsPage} /></Route>
      <Route path="/settings"><ProtectedRoute component={SettingsPage} /></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
