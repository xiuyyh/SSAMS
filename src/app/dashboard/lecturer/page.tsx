"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Calendar, QrCode as QrIcon, BarChart3, LogOut, Clock, ChevronRight, UserCheck, Edit2, Trash2, Building2, Timer, Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useAuth, useFirestore, useCollection, useUser, useMemoFirebase } from "@/firebase";
import { collection, query, where, addDoc, orderBy, updateDoc, deleteDoc, doc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { QRCodeSVG } from 'qrcode.react';

export default function LecturerDashboard() {
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [viewingSessionId, setViewingSessionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("courses");
  const [newSessionData, setNewSessionData] = useState<any>(null);

  // CRUD States
  const [editingCourse, setEditingCourse] = useState<any>(null);
  const [editingDept, setEditingDept] = useState<any>(null);

  // Departments Query: Only show departments created by this lecturer
  const departmentsQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, "departments"),
      where("lecturerId", "==", user.uid),
      orderBy("name", "asc")
    );
  }, [db, user?.uid]);

  const { data: departments, isLoading: deptsLoading } = useCollection(departmentsQuery);

  // Courses Query
  const coursesQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, "courses"), 
      where("lecturerId", "==", user.uid),
      orderBy("name", "asc")
    );
  }, [db, user?.uid]);

  const { data: courses, isLoading: coursesLoading } = useCollection(coursesQuery);

  // Sessions Query
  const sessionsQuery = useMemoFirebase(() => {
    if (!db || !selectedCourseId) return null;
    return query(
      collection(db, "sessions"),
      where("courseId", "==", selectedCourseId),
      orderBy("sessionDate", "desc")
    );
  }, [db, selectedCourseId]);

  const { data: sessions } = useCollection(sessionsQuery);

  // Attendance Records Query
  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !viewingSessionId) return null;
    return query(
      collection(db, "attendanceRecords"),
      where("courseSessionId", "==", viewingSessionId),
      orderBy("timestamp", "desc")
    );
  }, [db, viewingSessionId]);

  const { data: attendanceList } = useCollection(attendanceQuery);

  const handleCreateCourse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user?.uid || !db) return;
    const formData = new FormData(e.currentTarget);
    const courseName = formData.get("name") as string;
    const level = formData.get("level") as string;
    const semester = formData.get("semester") as string;
    const department = formData.get("department") as string;

    addDoc(collection(db, "courses"), {
      name: courseName,
      courseCode: courseName.substring(0, 3).toUpperCase() + Math.floor(Math.random() * 900 + 100),
      department,
      level,
      semester,
      lecturerId: user.uid,
    });
    toast({ title: "Course created!" });
    (e.target as HTMLFormElement).reset();
  };

  const handleUpdateCourse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!db || !editingCourse) return;
    const formData = new FormData(e.currentTarget);
    const courseName = formData.get("name") as string;
    const level = formData.get("level") as string;
    const semester = formData.get("semester") as string;
    const department = formData.get("department") as string;

    updateDoc(doc(db, "courses", editingCourse.id), {
      name: courseName,
      department,
      level,
      semester,
    });
    setEditingCourse(null);
    toast({ title: "Course updated!" });
  };

  const handleDeleteCourse = async (id: string) => {
    if (!db) return;
    deleteDoc(doc(db, "courses", id));
    toast({ title: "Course deleted" });
  };

  const handleCreateDept = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user?.uid || !db) return;
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;

    addDoc(collection(db, "departments"), {
      name,
      lecturerId: user.uid,
    });
    toast({ title: "Department added!" });
    (e.target as HTMLFormElement).reset();
  };

  const handleUpdateDept = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!db || !editingDept) return;
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;

    updateDoc(doc(db, "departments", editingDept.id), { name });
    setEditingDept(null);
    toast({ title: "Department updated!" });
  };

  const handleDeleteDept = async (id: string) => {
    if (!db) return;
    deleteDoc(doc(db, "departments", id));
    toast({ title: "Department removed" });
  };

  const handleGenerateSession = async (e: any) => {
    e.preventDefault();
    if (!selectedCourseId || !user?.uid || !db) return;
    
    const formData = new FormData(e.currentTarget);
    const topic = formData.get("topic") as string || "General Lecture";
    const duration = parseInt(formData.get("duration") as string) || 30;
    const qrValue = `${selectedCourseId}-${Date.now()}`;
    const expiresAt = new Date(Date.now() + duration * 60000);

    addDoc(collection(db, "sessions"), {
      courseId: selectedCourseId,
      sessionDate: new Date().toISOString(),
      topic,
      qrCodeValue: qrValue,
      qrCodeExpiresAt: expiresAt.toISOString(),
      lecturerId: user.uid,
    });
    setNewSessionData({ qrCodeValue: qrValue, expiresAt, topic });
    toast({ title: "Session started!" });
  };

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push("/");
    });
  };

  if (coursesLoading || deptsLoading) {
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
            <p className="text-muted-foreground text-sm font-body">Manage courses, departments, and attendance.</p>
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
                    <DialogDescription>Assign this course to one of your departments.</DialogDescription>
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
                          {departments?.length === 0 ? (
                            <div className="p-2 text-xs text-muted-foreground italic">No departments found. Add one in the Departments tab.</div>
                          ) : (
                            departments?.map(d => (
                              <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>
                            ))
                          )}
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

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white/50 backdrop-blur-sm p-1">
            <TabsTrigger value="courses">My Courses</TabsTrigger>
            <TabsTrigger value="departments">Departments</TabsTrigger>
            <TabsTrigger value="sessions" disabled={!selectedCourseId}>Active Course Sessions</TabsTrigger>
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
                  <Card key={course.id} className="group hover:shadow-md transition-all border-l-4 border-l-primary flex flex-col">
                    <CardHeader className="flex-1">
                      <div className="flex justify-between items-start">
                        <Badge variant="secondary" className="uppercase text-[10px] tracking-wider font-bold">
                          {course.courseCode}
                        </Badge>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingCourse(course)}>
                            <Edit2 className="h-3 w-3" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Course?</AlertDialogTitle>
                                <AlertDialogDescription>This will permanently remove {course.name} and all its session data.</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteCourse(course.id)} className="bg-destructive">Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                      <CardTitle className="font-headline text-lg mt-2">{course.name}</CardTitle>
                      <CardDescription>{course.department} • Level {course.level}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-0">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Users className="mr-2 h-4 w-4" />
                        Semester {course.semester}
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

          <TabsContent value="departments" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle className="font-headline flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    Manage Departments
                  </CardTitle>
                  <CardDescription>Only departments you create will be available for your courses.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateDept} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="deptName">New Department Name</Label>
                      <Input id="deptName" name="name" placeholder="e.g. Computer Science" required />
                    </div>
                    <Button type="submit" className="w-full">Add Department</Button>
                  </form>
                </CardContent>
              </Card>

              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-lg font-bold font-headline">Your Departments</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {departments?.length === 0 ? (
                    <p className="text-muted-foreground italic col-span-full py-8 text-center border-2 border-dashed rounded-lg">No departments defined yet. Add your first department to begin.</p>
                  ) : (
                    departments?.map(dept => (
                      <div key={dept.id} className="flex items-center justify-between p-4 border rounded-lg bg-white shadow-sm">
                        <span className="font-medium">{dept.name}</span>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="icon" onClick={() => setEditingDept(dept)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteDept(dept.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="sessions" className="space-y-6">
            <div className="flex items-center gap-4 mb-4">
               <Button variant="ghost" size="sm" onClick={() => setActiveTab("courses")}>&larr; Back to Courses</Button>
               <h2 className="text-xl font-bold font-headline">{selectedCourse?.name}</h2>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-1 space-y-6">
                <Card className="bg-primary text-white">
                  <CardHeader>
                    <CardTitle className="font-headline">Launch Session</CardTitle>
                    <CardDescription className="text-primary-foreground/80">Start a new session and generate a QR code</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {!newSessionData ? (
                      <form onSubmit={handleGenerateSession} className="space-y-4">
                        <div className="space-y-2">
                           <Label htmlFor="topic" className="text-white">Session Topic</Label>
                           <Input name="topic" placeholder="e.g. Intro to Algorithms" className="bg-white/10 border-white/20 text-white placeholder:text-white/50" />
                        </div>
                        <div className="space-y-2">
                           <Label htmlFor="duration" className="text-white flex items-center gap-2">
                             <Timer className="h-4 w-4" /> Duration (Minutes)
                           </Label>
                           <Input type="number" name="duration" defaultValue="30" min="5" max="240" className="bg-white/10 border-white/20 text-white placeholder:text-white/50" />
                        </div>
                        <Button type="submit" className="w-full bg-white text-primary hover:bg-secondary">
                          Generate QR Code
                        </Button>
                      </form>
                    ) : (
                      <div className="p-4 bg-white rounded-lg flex flex-col items-center gap-4 animate-in zoom-in duration-300">
                        <div className="w-full aspect-square bg-white flex items-center justify-center border-2 border-primary rounded-md p-4">
                           <QRCodeSVG value={newSessionData.qrCodeValue} size={256} className="w-full h-full" />
                        </div>
                        <div className="text-center">
                           <p className="text-xs font-bold text-primary mb-1 uppercase">Session Token</p>
                           <code className="text-sm bg-primary/10 px-2 py-1 rounded text-primary break-all">{newSessionData.qrCodeValue}</code>
                           <p className="text-[10px] text-muted-foreground mt-2 italic">Expires {new Date(newSessionData.expiresAt).toLocaleTimeString()}</p>
                        </div>
                        <Button 
                          variant="destructive" 
                          size="sm" 
                          className="w-full" 
                          onClick={() => setNewSessionData(null)}
                        >
                          Close QR Display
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
                    <CardDescription>Previous class sessions and attendance logs</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {sessions?.length === 0 ? (
                        <p className="text-muted-foreground text-sm italic py-10 text-center">No sessions launched for this course yet.</p>
                      ) : (
                        sessions?.map((session) => {
                          const isActive = new Date(session.qrCodeExpiresAt) > new Date();
                          return (
                            <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                              <div className="flex items-center gap-4">
                                <div className={`p-2 rounded-full ${isActive ? 'bg-green-100 text-green-700' : 'bg-primary/10 text-primary'}`}>
                                  {isActive ? <QrIcon className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-bold text-sm">{session.topic}</p>
                                    {isActive && <Badge className="text-[8px] h-4 bg-green-500 hover:bg-green-600">ACTIVE</Badge>}
                                  </div>
                                  <p className="text-xs text-muted-foreground">{new Date(session.sessionDate).toLocaleDateString()} • {new Date(session.sessionDate).toLocaleTimeString()}</p>
                                </div>
                              </div>
                              <div className="flex gap-2">
                                {isActive && (
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="border-green-200 text-green-700 hover:bg-green-50"
                                    onClick={() => setNewSessionData({ 
                                      qrCodeValue: session.qrCodeValue, 
                                      expiresAt: session.qrCodeExpiresAt, 
                                      topic: session.topic 
                                    })}
                                  >
                                    <Maximize2 className="h-3 w-3 mr-1" /> Reopen QR
                                  </Button>
                                )}
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={() => setViewingSessionId(session.id)}>View Logs</Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-2xl">
                                    <DialogHeader>
                                      <DialogTitle>Attendance Log: {session.topic}</DialogTitle>
                                      <DialogDescription>Student participation for this specific session.</DialogDescription>
                                    </DialogHeader>
                                    <ScrollArea className="max-h-[60vh] mt-4 pr-4">
                                      <div className="space-y-2">
                                        {!attendanceList || attendanceList.length === 0 ? (
                                          <p className="text-center py-12 text-muted-foreground italic">No students recorded yet.</p>
                                        ) : (
                                          attendanceList.map((record) => (
                                            <div key={record.id} className="flex items-center justify-between p-3 border rounded-md bg-white">
                                              <div className="flex items-center gap-3">
                                                <div className="p-2 bg-green-50 rounded-full">
                                                  <UserCheck className="h-4 w-4 text-green-600" />
                                                </div>
                                                <div>
                                                  <p className="font-bold text-sm">{record.studentName || 'Student'}</p>
                                                  <p className="text-[10px] text-muted-foreground">{record.studentId}</p>
                                                </div>
                                              </div>
                                              <Badge variant="outline" className="text-[10px] font-mono">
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
                            </div>
                          );
                        })
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Course Dialog */}
      <Dialog open={!!editingCourse} onOpenChange={(open) => !open && setEditingCourse(null)}>
        <DialogContent>
          <form onSubmit={handleUpdateCourse}>
            <DialogHeader>
              <DialogTitle>Edit Course</DialogTitle>
              <DialogDescription>Update the details for this course.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="editName">Course Title</Label>
                <Input id="editName" name="name" defaultValue={editingCourse?.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editDept">Department</Label>
                <Select name="department" defaultValue={editingCourse?.department} required>
                  <SelectTrigger><SelectValue placeholder="Select Department" /></SelectTrigger>
                  <SelectContent>
                    {departments?.map(d => (
                      <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="editLevel">Level</Label>
                  <Select name="level" defaultValue={editingCourse?.level} required>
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
                  <Label htmlFor="editSemester">Semester</Label>
                  <Select name="semester" defaultValue={editingCourse?.semester} required>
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
              <Button type="submit" className="w-full">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Department Dialog */}
      <Dialog open={!!editingDept} onOpenChange={(open) => !open && setEditingDept(null)}>
        <DialogContent>
          <form onSubmit={handleUpdateDept}>
            <DialogHeader>
              <DialogTitle>Edit Department</DialogTitle>
              <DialogDescription>Rename this academic department.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="editDeptName">Name</Label>
                <Input id="editDeptName" name="name" defaultValue={editingDept?.name} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" className="w-full">Update Name</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
