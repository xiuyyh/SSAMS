"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Calendar, QrCode as QrIcon, BarChart3, LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useAuth, useFirestore, useCollection, useUser, useMemoFirebase } from "@/firebase";
import { collection, query, where, addDoc, serverTimestamp, doc, setDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

export default function LecturerDashboard() {
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [activeTab, setActiveTab] = useState("courses");
  const [newSessionData, setNewSessionData] = useState<any>(null);

  const coursesQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, "courses"), where("lecturerId", "==", user.uid));
  }, [db, user]);

  const { data: courses, isLoading: coursesLoading } = useCollection(coursesQuery);

  const handleCreateCourse = async (e: any) => {
    e.preventDefault();
    if (!user) return;
    const formData = new FormData(e.currentTarget);
    const courseName = formData.get("name") as string;
    const level = formData.get("level") as string;
    const semester = formData.get("semester") as string;

    try {
      const lecturerDoc = await doc(db, "lecturers", user.uid);
      const courseRef = await addDoc(collection(db, "courses"), {
        name: courseName,
        courseCode: courseName.substring(0, 3).toUpperCase() + Math.floor(Math.random() * 900 + 100),
        department: "CS", // Should ideally fetch from lecturer profile
        level,
        semester,
        lecturerId: user.uid,
        studentIds: [],
      });
      toast({ title: "Course created!" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error creating course", description: error.message });
    }
  };

  const handleGenerateSession = async () => {
    if (!selectedCourseId || !user) return;
    setIsGeneratingQr(true);
    const qrValue = `${selectedCourseId}-${Date.now()}`;
    const expiresAt = new Date(Date.now() + 15 * 60000); // 15 mins

    try {
      const sessionRef = await addDoc(collection(db, `courses/${selectedCourseId}/sessions`), {
        courseId: selectedCourseId,
        sessionDate: new Date().toISOString(),
        topic: "Today's Lecture",
        qrCodeValue: qrValue,
        qrCodeGeneratedAt: new Date().toISOString(),
        qrCodeExpiresAt: expiresAt.toISOString(),
        lecturerId: user.uid,
      });
      setNewSessionData({ qrCodeValue: qrValue, expiresAt });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error creating session", description: error.message });
      setIsGeneratingQr(false);
    }
  };

  const handleLogout = () => {
    auth.signOut();
    router.push("/");
  };

  if (coursesLoading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Lecturer Portal</h1>
            <p className="text-muted-foreground">Manage your courses and track attendance</p>
          </div>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-primary">
                  <Plus className="mr-2 h-4 w-4" /> New Course
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleCreateCourse}>
                  <DialogHeader>
                    <DialogTitle>Create New Course</DialogTitle>
                    <DialogDescription>Setup your course details to begin tracking attendance.</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Course Name</Label>
                      <Input id="name" name="name" placeholder="e.g. Distributed Systems" required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="level">Target Level</Label>
                        <Select name="level" required>
                          <SelectTrigger><SelectValue placeholder="Level" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="100">100 Level</SelectItem>
                            <SelectItem value="200">200 Level</SelectItem>
                            <SelectItem value="300">300 Level</SelectItem>
                            <SelectItem value="400">400 Level</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="semester">Target Semester</Label>
                        <Select name="semester" required>
                          <SelectTrigger><SelectValue placeholder="Semester" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1st Semester</SelectItem>
                            <SelectItem value="2">2nd Semester</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="bg-primary">Create Course</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </Button>
          </div>
        </header>

        <Tabs defaultValue="courses" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white/50 backdrop-blur-sm">
            <TabsTrigger value="courses">My Courses</TabsTrigger>
            <TabsTrigger value="sessions">Manage Sessions</TabsTrigger>
          </TabsList>

          <TabsContent value="courses" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses?.map((course) => (
                <Card key={course.id} className="group hover:shadow-lg transition-all border-l-4 border-l-primary">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <Badge variant="secondary" className="mb-2 uppercase text-[10px] tracking-wider font-bold bg-accent/20 text-accent-foreground">
                        {course.courseCode} • Level {course.level}
                      </Badge>
                      <div className="p-2 rounded-full bg-primary/5 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                        <Calendar className="h-4 w-4" />
                      </div>
                    </div>
                    <CardTitle className="font-headline">{course.name}</CardTitle>
                    <CardDescription>Semester {course.semester}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Users className="mr-2 h-4 w-4 text-primary" />
                      {course.studentIds?.length || 0} Students Registered
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 text-primary border-primary hover:bg-primary/5"
                        onClick={() => {
                          setSelectedCourseId(course.id);
                          setActiveTab("sessions");
                        }}
                      >
                        Manage Sessions
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="sessions" className="space-y-6">
            {!selectedCourseId ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white/50 rounded-xl border border-dashed border-primary/30">
                <BarChart3 className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                <p className="text-muted-foreground">Select a course from 'My Courses' to manage sessions</p>
                <Button variant="link" onClick={() => setActiveTab("courses")}>Back to Courses</Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-6">
                  <Card className="bg-primary text-white overflow-hidden relative">
                    <div className="absolute right-[-20px] top-[-20px] opacity-10">
                      <QrIcon size={120} />
                    </div>
                    <CardHeader>
                      <CardTitle className="font-headline">New Session</CardTitle>
                      <CardDescription className="text-primary-foreground/80">Generate a QR code for today's lecture</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 relative z-10">
                      {!newSessionData ? (
                        <Button 
                          className="w-full bg-white text-primary hover:bg-secondary font-bold"
                          onClick={handleGenerateSession}
                        >
                          Generate QR Code
                        </Button>
                      ) : (
                        <div className="p-4 bg-white rounded-lg flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-300">
                          <div className="w-48 h-48 bg-gray-100 flex items-center justify-center border-2 border-primary rounded-md p-2">
                             <QrIcon className="h-40 w-40 text-primary" />
                          </div>
                          <p className="text-xs text-primary font-bold text-center">Session Code: {newSessionData.qrCodeValue}<br/>Expires in 15:00</p>
                          <Button variant="outline" size="sm" className="w-full text-destructive border-destructive" onClick={() => { setNewSessionData(null); setIsGeneratingQr(false); }}>End Session</Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <div className="lg:col-span-2 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-headline">Recent Sessions</CardTitle>
                      <CardDescription>View performance and attendance history</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-sm italic">Session attendance logs will appear here once students start scanning.</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
