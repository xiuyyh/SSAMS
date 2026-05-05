
"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, collection, query, orderBy } from "firebase/firestore";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { UserCircle, GraduationCap, Loader2 } from "lucide-react";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  
  const [role, setRole] = useState<"student" | "lecturer">("student");
  const [loading, setLoading] = useState(false);

  // Fetch all departments for joining. 
  // We use public read rules to allow this before login.
  const departmentsQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, "departments"), orderBy("name", "asc"));
  }, [db]);

  const { data: departments, isLoading: deptsLoading } = useCollection(departmentsQuery);

  useEffect(() => {
    const roleParam = searchParams.get("role");
    if (roleParam === "lecturer" || roleParam === "student") {
      setRole(roleParam as "student" | "lecturer");
    }
  }, [searchParams]);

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
        description: `Welcome to SSAMS as a ${role}.`,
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
      <div className="hidden lg:flex lg:w-1/2 relative bg-primary">
        {authBg && (
          <Image
            src={authBg}
            alt="SSAMS Registration"
            fill
            className="object-cover opacity-80"
            priority
            data-ai-hint="academic study"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-transparent flex items-end p-16">
          <div className="max-w-md text-white z-10">
            <h1 className="text-5xl font-headline font-bold mb-6">Join SSAMS</h1>
            <p className="text-xl font-body opacity-90">Secure Student Attendance Management System for the modern campus.</p>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24 overflow-y-auto">
        <div className="w-full max-w-md space-y-8 my-auto">
          <div className="text-center lg:text-left">
            <div className="flex items-center gap-2 mb-2 text-primary font-bold uppercase tracking-wider text-sm justify-center lg:justify-start">
              {role === "lecturer" ? <UserCircle className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
              {role === "lecturer" ? "Lecturer Registration" : "Student Registration"}
            </div>
            <h2 className="text-4xl font-headline font-bold text-primary">Get Started</h2>
            <p className="text-muted-foreground mt-2 font-body">Provide your details to set up your profile.</p>
          </div>

          <Card className="shadow-2xl border-none overflow-hidden">
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-6 pt-8">
                <div className="space-y-3">
                  <Label className="text-primary font-bold">I am a:</Label>
                  <RadioGroup value={role} onValueChange={(v: any) => setRole(v)} className="flex gap-4">
                    <div className={`flex items-center space-x-2 p-3 rounded-lg border-2 transition-all cursor-pointer ${role === 'student' ? 'border-primary bg-primary/5' : 'border-transparent bg-accent/10'}`}>
                      <RadioGroupItem value="student" id="student" />
                      <Label htmlFor="student" className="cursor-pointer font-bold flex items-center gap-2">
                        <GraduationCap className="h-4 w-4" /> Student
                      </Label>
                    </div>
                    <div className={`flex items-center space-x-2 p-3 rounded-lg border-2 transition-all cursor-pointer ${role === 'lecturer' ? 'border-primary bg-primary/5' : 'border-transparent bg-accent/10'}`}>
                      <RadioGroupItem value="lecturer" id="lecturer" />
                      <Label htmlFor="lecturer" className="cursor-pointer font-bold flex items-center gap-2">
                        <UserCircle className="h-4 w-4" /> Lecturer
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input id="firstName" name="firstName" placeholder="Emma" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input id="lastName" name="lastName" placeholder="Smith" required />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">University Email</Label>
                  <Input id="email" name="email" type="email" placeholder="emma@university.edu" required />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dept">Department</Label>
                  <Select name="dept" required>
                    <SelectTrigger>
                      <SelectValue placeholder={deptsLoading ? "Loading..." : "Select Department"} />
                    </SelectTrigger>
                    <SelectContent>
                      {deptsLoading ? (
                        <div className="flex items-center justify-center p-4">
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          <span className="text-sm">Fetching departments...</span>
                        </div>
                      ) : (
                        departments && departments.length > 0 ? (
                          departments.map((d) => (
                            <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>
                          ))
                        ) : (
                          <div className="p-4 text-center">
                            <p className="text-xs text-muted-foreground italic mb-2">No departments found.</p>
                            <p className="text-[10px] text-primary">Note: Departments are created by lecturers.</p>
                          </div>
                        )
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {role === "student" && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="level">Academic Level</Label>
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
                          <SelectItem value="1">1st Semester</SelectItem>
                          <SelectItem value="2">2nd Semester</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="password">Security Password</Label>
                  <Input id="password" name="password" type="password" required />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col space-y-4 pb-8">
                <Button type="submit" className="w-full h-12 text-lg shadow-lg" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : "Complete Registration"}
                </Button>
                
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-4">
                    Already a member?{" "}
                    <Link href={`/?role=${role}`} className="text-primary font-bold hover:underline">
                      Sign In
                    </Link>
                  </div>
                </div>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function Signup() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading registration portal...</div>}>
      <SignupForm />
    </Suspense>
  );
}
