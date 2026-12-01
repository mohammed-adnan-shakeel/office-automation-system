import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { GraduationCap, Eye, EyeOff, LogIn } from "lucide-react";
import Logo from "../assets/favicon.svg?react";
import Loginbg from "../assets/loginbg.svg?react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const Login: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter both username and password",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const success = await login(username, password);

      if (success) {
        toast({
          title: "Welcome!",
          description: "Login successful",
        });
        navigate("/dashboard");
      } else {
        toast({
          title: "Login Failed",
          description: "Invalid username or password",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred during login",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-background flex-col justify-between p-12">
        <div className="flex items-center gap-3">
          <Logo className="w-20 h-20" />

          <div>
            <h1 className="font-bold text-primary text-4xl">
              Office Automation
            </h1>
            <p className="text-sidebar-background/60 text-2xl">
              Management System
            </p>
          </div>
        </div>

        <Loginbg className="w-90 h-60" />

        <div className="space-y-6">
          <h2 className="text-4xl font-bold text-primary leading-tight">
            Streamline Your
            <br />
            College Office
            <br />
            Operations
          </h2>
          <p className="text-sidebar-background/70 text-lg max-w-md">
            Manage student records, fee collection, dues tracking, and generate
            reports - all in one secure platform.
          </p>
        </div>

        {/*}
        <p className="text-sidebar-foreground/50 text-sm">
          © {new Date().getFullYear()} Engineering College. All rights reserved.
        </p>*/}
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <Logo className="w-20 h-20" />
            <div>
              <h1 className="font-bold text-primary text-3xl">
                Office Automation
              </h1>
              <p className="text-sidebar-background/60 text-1.8xl">
                Management System
              </p>
            </div>
          </div>

          <div className="text-center lg:text-left">
            <h2 className="text-2xl font-bold">Welcome back</h2>
            <p className="text-muted-foreground mt-2">
              Sign in to your account to continue
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full h-11" disabled={isLoading}>
              {isLoading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground" />
              ) : (
                <>
                  <LogIn className="w-5 h-5 mr-2" />
                  Sign In
                </>
              )}
            </Button>
          </form>

          <div>
            <p className="text-muted-foreground text-sm">
              Designed & Developed by{" "}
              <a
                href="https://mohammed-adnan-shakeel.github.io"
                target="_blank"
                className="text-3l font-bold text-primary leading-tight"
              >
                Mohammed Adnan Shakeel
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
