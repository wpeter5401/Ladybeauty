import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/home";
import Admin from "@/pages/admin";
import AdminLoginPage from "./pages/admin-login";
import NotFound from "@/pages/not-found";
import AIAssistant from "./components/ai-assistant";
import { useState, useEffect } from "react";
import React from "react";
import WishlistPage from './pages/wishlist';
import ProductPage from './pages/product';
import CollectionPage from './pages/collection';
import FitGuidePage from './pages/fit-guide';
import LocationCategoryPage from './pages/location-category';
import { testSupabaseConnection } from "@/lib/testSupabase";

function Router() {
  // Test Supabase connection on app load (console only)
  useEffect(() => {
    testSupabaseConnection();
  }, []);

  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/p/:category/:slug" component={ProductPage} />
      <Route path="/nairobi/:category" component={LocationCategoryPage} />
      <Route path="/kenya/:category" component={LocationCategoryPage} />
      <Route path="/c/:slug" component={() => <CollectionPage />} />
      <Route path="/m/:slug" component={() => <CollectionPage />} />
      <Route path="/color/:slug" component={() => <CollectionPage />} />
      <Route path="/size/:slug" component={() => <CollectionPage />} />
      <Route path="/location/:slug" component={() => <CollectionPage />} />
      <Route path="/fit-guide" component={FitGuidePage} />
      <Route path="/admin" component={Admin} />
      <Route path="/admin/login" component={AdminLoginPage} />
      <Route path="/wishlist" component={WishlistPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function ErrorBoundary({ children }: { children: React.ReactNode }) {
  const [error, setError] = useState<Error | null>(null);
  if (error) {
    return (
      <div style={{ color: 'red', padding: 32 }}>
        <h1>Something went wrong.</h1>
        <pre>{error.stack}</pre>
      </div>
    );
  }
  return (
    <React.Suspense fallback={<div>Loading...</div>}>
      {children}
    </React.Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
          <AIAssistant />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;