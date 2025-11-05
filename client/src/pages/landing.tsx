import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileText, CheckCircle, Shield, Clock, Phone } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiGoogle, SiFacebook, SiDropbox } from "react-icons/si";

export default function Landing() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [, setLocation] = useLocation();

  const loginMutation = useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
        credentials: "include",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Login failed");
      }

      return response.json();
    },
    onSuccess: () => {
      window.location.href = "/";
    },
    onError: (error: Error) => {
      setError(error.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    loginMutation.mutate({ email, password });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b border-border bg-background/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
                <SiDropbox className="w-6 h-6 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">Document Management System</h1>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center px-3 py-1.5 bg-primary/10 rounded-full">
                <span className="text-xs font-medium text-primary">Modern Document Control</span>
              </div>
              <h2 className="text-3xl lg:text-4xl font-bold text-foreground leading-tight">
                Streamline Your Document Workflows
              </h2>
              <p className="text-base text-muted-foreground leading-relaxed">
                A secure, role-based system for managing SOPs, forms, and revisions with approval workflows and version control.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="group flex gap-3 p-3 rounded-lg hover:bg-primary/5 transition-all">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-blue-500/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-foreground">Document Creation</h3>
                  <p className="text-xs text-muted-foreground">Upload documents with metadata</p>
                </div>
              </div>

              <div className="group flex gap-3 p-3 rounded-lg hover:bg-primary/5 transition-all">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-500/20 to-green-500/10 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-foreground">Approval Workflow</h3>
                  <p className="text-xs text-muted-foreground">Multi-level approval process</p>
                </div>
              </div>

              <div className="group flex gap-3 p-3 rounded-lg hover:bg-primary/5 transition-all">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-purple-500/10 flex items-center justify-center flex-shrink-0">
                  <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-foreground">Access Control</h3>
                  <p className="text-xs text-muted-foreground">Role-based permissions</p>
                </div>
              </div>

              <div className="group flex gap-3 p-3 rounded-lg hover:bg-primary/5 transition-all">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-500/20 to-orange-500/10 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-foreground">Version Tracking</h3>
                  <p className="text-xs text-muted-foreground">Complete version history</p>
                </div>
              </div>
            </div>
          </div>

          <Card className="p-6 shadow-2xl border-primary/10 bg-background/80 backdrop-blur-sm">
            <h3 className="text-xl font-bold text-card-foreground mb-4">Sign In</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>

              {error && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <div className="mt-4 space-y-2">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <Button
                  variant="outline"
                  type="button"
                  disabled
                  className="w-full"
                  data-testid="button-login-google"
                >
                  <SiGoogle className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  disabled
                  className="w-full"
                  data-testid="button-login-facebook"
                >
                  <SiFacebook className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  disabled
                  className="w-full"
                  data-testid="button-login-phone"
                >
                  <Phone className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="mt-4 p-3 bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg border border-primary/20">
              <p className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                Demo Credentials:
              </p>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-blue-600 dark:text-blue-400">Creator:</span>
                  <span className="text-foreground">creator@gmail.com / creator123</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-green-600 dark:text-green-400">Approver:</span>
                  <span className="text-foreground">approver@gmail.com / approver123</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-purple-600 dark:text-purple-400">Issuer:</span>
                  <span className="text-foreground">issuer@gmail.com / issuer123</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </main>

      <footer className="border-t border-border mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-sm text-muted-foreground">
            © 2024 Document Management System. All rights reserved.
          </p>
          <p className="text-center text-xs text-muted-foreground mt-2">
            Designed and maintained by cybaemtech
          </p>
        </div>
      </footer>
    </div>
  );
}
