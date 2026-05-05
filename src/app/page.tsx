
"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ShieldCheck, UserCircle, GraduationCap } from "lucide-react";
import { useAuth, useFirestore, useUser } from "@/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const roleParam = searchParams.get("role") || "student";
  const isLecturer = roleParam === "lecturer";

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
            alt="SSAMS Academic Environment"
            fill
            className="object-cover opacity-80"
            priority
            data-ai-hint="academic study"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent flex items-end p-16">
          <div className="max-w-md text-white z-10">
            <h1 className="text-5xl font-headline font-bold mb-6">SSAMS</h1>
            <p className="text-xl font-body opacity-90">Secure Student Attendance Management System.</p>
          </div>
        </div>
      </div>

      {/* Right side: Login Card */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24">
        <div className="w-full max-w-md space-y-8">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left mb-8">
            <div className="flex items-center gap-2 mb-2 text-primary font-bold uppercase tracking-wider text-sm">
              {isLecturer ? <UserCircle className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
              {isLecturer ? "Lecturer Access" : "Student Access"}
            </div>
            <h2 className="text-4xl font-headline font-bold text-primary tracking-tight">Welcome Back</h2>
            <p className="text-muted-foreground mt-2 font-body">Enter your credentials to access your {isLecturer ? "lecturer" : "student"} dashboard</p>
          </div>

          <Card className="shadow-2xl border-none bg-white overflow-hidden">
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
                  {loading ? "Verifying..." : `Sign In as ${isLecturer ? "Lecturer" : "Student"}`}
                </Button>
                
                <div className="flex flex-col gap-4 text-center">
                  <div className="text-sm text-muted-foreground">
                    New to the platform?{" "}
                    <Link href={`/signup?role=${roleParam}`} className="text-primary font-bold hover:underline">
                      Create account
                    </Link>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Switch Portal</p>
                    <Link 
                      href={isLecturer ? "/?role=student" : "/?role=lecturer"} 
                      className="text-xs inline-flex items-center gap-2 py-2 px-4 rounded-full bg-accent/10 text-primary font-bold hover:bg-accent/20 transition-colors"
                    >
                      {isLecturer ? "Go to Student Login" : "Go to Lecturer Login"}
                    </Link>
                  </div>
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

export default function Login() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading portal...</div>}>
      <LoginForm />
    </Suspense>
  );
}
