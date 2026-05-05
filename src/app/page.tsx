
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck } from "lucide-react";
import { useAuth, useFirestore, useUser } from "@/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function Login() {
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const authBg = PlaceHolderImages.find(img => img.id === "auth-bg")?.imageUrl;

  useEffect(() => {
    if (user && !isUserLoading) {
      const checkRole = async () => {
        const lecturerDoc = await getDoc(doc(db, "lecturers", user.uid));
        if (lecturerDoc.exists()) {
          router.push("/dashboard/lecturer");
          return;
        }
        const studentDoc = await getDoc(doc(db, "students", user.uid));
        if (studentDoc.exists()) {
          router.push("/dashboard/student");
          return;
        }
      };
      checkRole();
    }
  }, [user, isUserLoading, db, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const loggedInUser = userCredential.user;

      const lecturerDoc = await getDoc(doc(db, "lecturers", loggedInUser.uid));
      if (lecturerDoc.exists()) {
        router.push("/dashboard/lecturer");
        return;
      }

      const studentDoc = await getDoc(doc(db, "students", loggedInUser.uid));
      if (studentDoc.exists()) {
        router.push("/dashboard/student");
        return;
      }

      throw new Error("User profile not found. Please contact support.");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login failed",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  if (isUserLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left side: Hero Image (visible on desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-primary">
        {authBg && (
          <Image
            src={authBg}
            alt="ScanAttend Pro Academic Environment"
            fill
            className="object-cover opacity-80"
            priority
            data-ai-hint="academic study"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent flex items-end p-16">
          <div className="max-w-md text-white z-10">
            <h1 className="text-5xl font-headline font-bold mb-6">ScanAttend Pro</h1>
            <p className="text-xl font-body opacity-90">Digitalizing academic attendance with security and precision.</p>
          </div>
        </div>
      </div>

      {/* Right side: Login Card */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24">
        <div className="w-full max-w-md space-y-8">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left mb-8">
            <h2 className="text-3xl font-headline font-bold text-primary tracking-tight">Welcome Back</h2>
            <p className="text-muted-foreground mt-2 font-body">Enter your credentials to access your academic dashboard</p>
          </div>

          <Card className="shadow-2xl border-none bg-white">
            <form onSubmit={handleLogin}>
              <CardContent className="space-y-6 pt-8">
                <div className="space-y-2">
                  <Label htmlFor="email">University Email</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@university.edu" 
                    className="h-12"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Link href="#" className="text-xs text-primary font-semibold hover:underline">Forgot password?</Link>
                  </div>
                  <Input 
                    id="password" 
                    type="password" 
                    className="h-12"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col space-y-6 pb-8">
                <Button type="submit" className="w-full h-12 text-lg bg-primary hover:bg-primary/90 transition-all shadow-lg" disabled={loading}>
                  {loading ? "Verifying..." : "Sign In"}
                </Button>
                <div className="text-center text-sm text-muted-foreground">
                  New to the platform?{" "}
                  <Link href="/signup" className="text-primary font-bold hover:underline">
                    Create your account
                  </Link>
                </div>
              </CardFooter>
            </form>
          </Card>
          
          <div className="flex items-center justify-center lg:justify-start gap-2 text-muted-foreground/60 text-xs mt-8">
            <ShieldCheck className="h-4 w-4" />
            <span className="font-medium">Secure Multi-Role Academic Portal</span>
          </div>
        </div>
      </div>
    </div>
  );
}
