
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { QrCode, ShieldCheck } from "lucide-react";
import { useAuth, useFirestore, useUser } from "@/firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center text-center">
          <div className="p-3 bg-primary/10 rounded-2xl mb-4">
            <QrCode className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-3xl font-headline font-bold text-primary tracking-tight">ScanAttend Pro</h1>
          <p className="text-muted-foreground mt-2 font-body">Academic Attendance Reimagined</p>
        </div>

        <Card className="shadow-xl border-t-4 border-t-primary">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-2xl font-headline">Welcome Back</CardTitle>
            <CardDescription className="font-body">Enter your credentials to access your dashboard</CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="name@university.edu" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required 
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="#" className="text-xs text-primary hover:underline">Forgot password?</Link>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required 
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <Button type="submit" className="w-full bg-primary" disabled={loading}>
                {loading ? "Logging in..." : "Log In"}
              </Button>
              <div className="text-center text-sm text-muted-foreground">
                New user?{" "}
                <Link href="/signup" className="text-primary font-bold hover:underline">
                  Create an account
                </Link>
              </div>
            </CardFooter>
          </form>
        </Card>
        
        <div className="flex items-center justify-center gap-2 text-muted-foreground/60 text-xs">
          <ShieldCheck className="h-3 w-3" />
          <span>Secure Academic Environment</span>
        </div>
      </div>
    </div>
  );
}
