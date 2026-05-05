
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useFirestore } from "@/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function Signup() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const [role, setRole] = useState<"student" | "lecturer">("student");
  const [loading, setLoading] = useState(false);

  const authBg = PlaceHolderImages.find(img => img.id === "auth-bg")?.imageUrl;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const firstName = formData.get("firstName") as string;
    const lastName = formData.get("lastName") as string;
    const dept = formData.get("dept") as string;
    const level = formData.get("level") as string;
    const semester = formData.get("semester") as string;

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      if (role === "lecturer") {
        await setDoc(doc(db, "lecturers", user.uid), {
          id: user.uid,
          name: `${firstName} ${lastName}`,
          email,
          department: dept,
        });
      } else {
        await setDoc(doc(db, "students", user.uid), {
          id: user.uid,
          name: `${firstName} ${lastName}`,
          email,
          department: dept,
          level,
          semester,
        });
      }

      toast({
        title: "Account created successfully",
        description: `Welcome to ScanAttend Pro as a ${role}.`,
      });
      router.push(role === "student" ? "/dashboard/student" : "/dashboard/lecturer");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Signup failed",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Left side: Hero Image (visible on desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-primary">
        {authBg && (
          <Image
            src={authBg}
            alt="ScanAttend Pro Registration"
            fill
            className="object-cover opacity-80"
            priority
            data-ai-hint="academic study"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent flex items-end p-16">
          <div className="max-w-md text-white z-10">
            <h1 className="text-5xl font-headline font-bold mb-6">Join the Network</h1>
            <p className="text-xl font-body opacity-90">Start your journey with ScanAttend Pro and experience modern attendance management.</p>
          </div>
        </div>
      </div>

      {/* Right side: Signup Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24 overflow-y-auto">
        <div className="w-full max-w-md space-y-8 my-auto">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-headline font-bold text-primary">Create Your Account</h2>
            <p className="text-muted-foreground mt-2 font-body">Choose your role and provide your academic details</p>
          </div>

          <Card className="shadow-2xl border-none">
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-6 pt-8">
                <div className="space-y-3">
                  <Label className="text-primary font-bold">I am registering as a...</Label>
                  <RadioGroup value={role} onValueChange={(v: any) => setRole(v)} className="flex gap-6">
                    <div className="flex items-center space-x-2 bg-accent/10 p-2 rounded-md hover:bg-accent/20 transition-colors">
                      <RadioGroupItem value="student" id="student" />
                      <Label htmlFor="student" className="cursor-pointer font-bold">Student</Label>
                    </div>
                    <div className="flex items-center space-x-2 bg-accent/10 p-2 rounded-md hover:bg-accent/20 transition-colors">
                      <RadioGroupItem value="lecturer" id="lecturer" />
                      <Label htmlFor="lecturer" className="cursor-pointer font-bold">Lecturer</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input id="firstName" name="firstName" placeholder="John" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input id="lastName" name="lastName" placeholder="Doe" required />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" placeholder="john@university.edu" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dept">Department</Label>
                  <Select name="dept" required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cs">Computer Science</SelectItem>
                      <SelectItem value="eng">Engineering</SelectItem>
                      <SelectItem value="bus">Business Administration</SelectItem>
                      <SelectItem value="med">Medicine</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {role === "student" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="level">Level</Label>
                      <Select name="level" required>
                        <SelectTrigger>
                          <SelectValue placeholder="Level" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="100">100 Level</SelectItem>
                          <SelectItem value="200">200 Level</SelectItem>
                          <SelectItem value="300">300 Level</SelectItem>
                          <SelectItem value="400">400 Level</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="semester">Semester</Label>
                      <Select name="semester" required>
                        <SelectTrigger>
                          <SelectValue placeholder="Semester" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">First</SelectItem>
                          <SelectItem value="2">Second</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" name="password" type="password" required />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col space-y-4 pb-8">
                <Button type="submit" className="w-full h-12 text-lg" disabled={loading}>
                  {loading ? "Creating Account..." : "Create Account"}
                </Button>
                <div className="text-center text-sm text-muted-foreground">
                  Already registered?{" "}
                  <Link href="/" className="text-primary font-bold hover:underline">
                    Sign In
                  </Link>
                </div>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
