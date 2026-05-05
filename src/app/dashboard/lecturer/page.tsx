
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Calendar, QrCode as QrIcon, BarChart3, LogOut, Clock, ChevronRight, UserCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useAuth, useFirestore, useCollection, useUser, useMemoFirebase } from "@/firebase";
import { collection, query, where, addDoc, orderBy } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function LecturerDashboard() {
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [viewingSessionId, setViewingSessionId] = useState<string | null>(null);
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [activeTab, setActiveTab] = useState("courses");
  const [newSessionData, setNewSessionData] = useState<any>(null);

  // Courses Query: List courses owned by this lecturer
  const coursesQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, "courses"), 
      where("lecturerId", "==", user.uid),
      orderBy("name", "asc")
    );
  }, [db, user?.uid]);

  const { data: courses, isLoading: coursesLoading } = useCollection(coursesQuery);

  // Sessions Query: List all sessions for the selected course
  const sessionsQuery = useMemoFirebase(() => {
    if (!db || !selectedCourseId) return null;
    return query(
      collection(db, "sessions"),
      where("courseId", "==", selectedCourseId),
      orderBy("sessionDate", "desc")
    );
  }, [db, selectedCourseId]);

  const { data: sessions } = useCollection(sessionsQuery);

  // Attendance Records for the currently viewed session
  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !viewingSessionId) return null;
    return query(
      collection(db, "attendanceRecords"),
      where("courseSessionId", "==", viewingSessionId),
      orderBy("timestamp", "desc")
    );
  }, [db, viewingSessionId]);

  const { data: attendanceList } = useCollection(attendanceQuery);

  const handleCreateCourse = async (e: any) => {
    e.preventDefault();
    if (!user?.uid || !db) return;
    const formData = new FormData(e.currentTarget);
    const courseName = formData.get("name") as string;
    const level = formData.get("level") as string;
    const semester = formData.get("semester") as string;
    const department = formData.get("department") as string;

    try {
      await addDoc(collection(db, "courses"), {
        name: courseName,
        courseCode: courseName.substring(0, 3).toUpperCase() + Math.floor(Math.random() * 900 + 100),
        department,
        level,
        semester,
        lecturerId: user.uid,
      });
      toast({ title: "Course created!" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error creating course", description: error.message });
    }
  };

  const handleGenerateSession = async (e: any) => {
    e.preventDefault();
    if (!selectedCourseId || !user?.uid || !db) return;
    setIsGeneratingQr(true);
    
    const formData = new FormData(e.currentTarget);
    const topic = formData.get("topic") as string || "General Lecture";
    const qrValue = `${selectedCourseId}-${Date.now()}`;
    const expiresAt = new Date(Date.now() + 30 * 60000); // 30 mins

    try {
      await addDoc(collection(db, "sessions"), {
        courseId: selectedCourseId,
        sessionDate: new Date().toISOString(),
        topic,
        qrCodeValue: qrValue,
        qrCodeExpiresAt: expiresAt.toISOString(),
        lecturerId: user.uid,
      });
      setNewSessionData({ qrCodeValue: qrValue, expiresAt, topic });
      toast({ title: "Session started!" });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error creating session", description: error.message });
      setIsGeneratingQr(false);
    }
  };

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push("/");
    });
  };

  if (coursesLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="text-muted-foreground animate-pulse">Loading dashboard...</p>
      </div>
    );
  }

  const selectedCourse = courses?.find(c => c.id === selectedCourseId);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
               <QrIcon className="h-6 w-6 text-primary" />
               <h1 className="text-2xl font-headline font-bold text-primary">Lecturer Portal</h1>
            </div>
            <p className="text-muted-foreground text-sm font-body">Secure Attendance Management System</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button className="bg-primary">
                  <Plus className="mr-2 h-4 w-4" /> Create Course
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleCreateCourse}>
                  <DialogHeader>
                    <DialogTitle>Setup New Course</DialogTitle>
                    <DialogDescription>Add a course to your roster to begin tracking attendance.</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Course Title</Label>
                      <Input id="name" name="name" placeholder="e.g. Distributed Computing" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="department">Department</Label>
                      <Select name="department" required>
                        <SelectTrigger><SelectValue placeholder="Select Department" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cs">Computer Science</SelectItem>
                          <SelectItem value="eng">Engineering</SelectItem>
                          <SelectItem value="bus">Business</SelectItem>
                          <SelectItem value="med">Medicine</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="level">Level</Label>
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
                        <Label htmlFor="semester">Semester</Label>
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
                    <Button type="submit" className="w-full">Create Course</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </header>

        <Tabs defaultValue="courses" value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white/50 backdrop-blur-sm p-1">
            <TabsTrigger value="courses">Dashboard</TabsTrigger>
            <TabsTrigger value="sessions" disabled={!selectedCourseId}>Sessions</TabsTrigger>
          </TabsList>

          <TabsContent value="courses" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses?.length === 0 ? (
                <div className="col-span-full py-20 text-center border-2 border-dashed rounded-xl">
                  <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground opacity-20 mb-4" />
                  <p className="text-muted-foreground">You haven't created any courses yet.</p>
                </div>
              ) : (
                courses?.map((course) => (
                  <Card key={course.id} className="group hover:shadow-md transition-all border-l-4 border-l-primary">
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <Badge variant="secondary" className="uppercase text-[10px] tracking-wider font-bold">
                          {course.courseCode}
                        </Badge>
                        <Calendar className="h-4 w-4 text-primary opacity-50" />
                      </div>
                      <CardTitle className="font-headline text-lg mt-2">{course.name}</CardTitle>
                      <CardDescription>Level {course.level} • Semester {course.semester}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Users className="mr-2 h-4 w-4" />
                        Active Class Roster
                      </div>
                      <Button 
                        className="w-full"
                        onClick={() => {
                          setSelectedCourseId(course.id);
                          setActiveTab("sessions");
                        }}
                      >
                        Manage Sessions <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="sessions" className="space-y-6">
            <div className="flex items-center gap-4 mb-4">
               <Button variant="ghost" size="sm" onClick={() => setActiveTab("courses")}>&larr; Back</Button>
               <h2 className="text-xl font-bold font-headline">{selectedCourse?.name}</h2>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 space-y-6">
                <Card className="bg-primary text-white">
                  <CardHeader>
                    <CardTitle className="font-headline">Launch Session</CardTitle>
                    <CardDescription className="text-primary-foreground/80">Generate a unique QR code for your class</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {!newSessionData ? (
                      <form onSubmit={handleGenerateSession} className="space-y-4">
                        <div className="space-y-2">
                           <Label htmlFor="topic" className="text-white">Topic</Label>
                           <Input name="topic" placeholder="e.g. Introduction to React" className="bg-white/10 border-white/20 text-white placeholder:text-white/50" />
                        </div>
                        <Button type="submit" className="w-full bg-white text-primary hover:bg-secondary">
                          Generate QR Code
                        </Button>
                      </form>
                    ) : (
                      <div className="p-4 bg-white rounded-lg flex flex-col items-center gap-4 animate-in zoom-in duration-300">
                        <div className="w-full aspect-square bg-gray-50 flex items-center justify-center border-2 border-primary rounded-md p-4">
                           <QrIcon className="h-full w-full text-primary" />
                        </div>
                        <div className="text-center">
                           <p className="text-xs font-bold text-primary mb-1">SESSION TOKEN</p>
                           <code className="text-sm bg-primary/10 px-2 py-1 rounded text-primary">{newSessionData.qrCodeValue}</code>
                           <p className="text-[10px] text-muted-foreground mt-2">Expires at {new Date(newSessionData.expiresAt).toLocaleTimeString()}</p>
                        </div>
                        <Button 
                          variant="destructive" 
                          size="sm" 
                          className="w-full" 
                          onClick={() => { setNewSessionData(null); setIsGeneratingQr(false); }}
                        >
                          Close QR Code
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-headline">Session History</CardTitle>
                    <CardDescription>Review past sessions and attendance logs</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {sessions?.length === 0 ? (
                        <p className="text-muted-foreground text-sm italic py-10 text-center">No sessions recorded yet.</p>
                      ) : (
                        sessions?.map((session) => (
                          <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-primary/10 rounded-full">
                                <Clock className="h-4 w-4 text-primary" />
                              </div>
                              <div>
                                <p className="font-bold text-sm">{session.topic}</p>
                                <p className="text-xs text-muted-foreground">{new Date(session.sessionDate).toLocaleDateString()} • {new Date(session.sessionDate).toLocaleTimeString()}</p>
                              </div>
                            </div>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" onClick={() => setViewingSessionId(session.id)}>View Logs</Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle>Attendance Log: {session.topic}</DialogTitle>
                                  <DialogDescription>List of students present for this session.</DialogDescription>
                                </DialogHeader>
                                <ScrollArea className="max-h-[60vh] mt-4">
                                  <div className="space-y-2">
                                    {!attendanceList || attendanceList.length === 0 ? (
                                      <p className="text-center py-8 text-muted-foreground italic">No students have marked attendance yet.</p>
                                    ) : (
                                      attendanceList.map((record) => (
                                        <div key={record.id} className="flex items-center justify-between p-3 border rounded-md">
                                          <div className="flex items-center gap-3">
                                            <div className="p-2 bg-green-50 rounded-full">
                                              <UserCheck className="h-4 w-4 text-green-600" />
                                            </div>
                                            <div>
                                              <p className="font-bold text-sm">{record.studentName || 'Student Name Unavailable'}</p>
                                              <p className="text-xs text-muted-foreground">{record.studentId}</p>
                                            </div>
                                          </div>
                                          <Badge variant="outline" className="text-[10px]">
                                            {new Date(record.timestamp).toLocaleTimeString()}
                                          </Badge>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                </ScrollArea>
                              </DialogContent>
                            </Dialog>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
