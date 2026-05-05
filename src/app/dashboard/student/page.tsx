
"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { QrCode as QrIcon, Clock, BookOpen, CheckCircle2, ScanLine, LogOut, GraduationCap, History, LayoutDashboard, Camera } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useFirestore, useCollection, useUser, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, where, addDoc, doc, getDocs, limit, orderBy } from "firebase/firestore";
import { useRouter } from "next/navigation";

export default function StudentDashboard() {
  const { toast } = useToast();
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const [isMarking, setIsMarking] = useState(false);
  const [sessionToken, setSessionToken] = useState("");
  const [activeTab, setActiveTab] = useState("active");
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isCameraOpened, setIsCameraOpened] = useState(false);

  const studentProfileRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, "students", user.uid);
  }, [db, user?.uid]);

  const { data: studentProfile, isLoading: profileLoading } = useDoc(studentProfileRef);

  // Broaden the query to fetch all courses in the student's department
  const allDeptCoursesQuery = useMemoFirebase(() => {
    if (!db || !studentProfile?.department) return null;
    return query(
      collection(db, "courses"),
      where("department", "==", studentProfile.department),
      orderBy("level", "asc"),
      orderBy("semester", "asc"),
      orderBy("name", "asc")
    );
  }, [db, studentProfile?.department]);

  const { data: allCourses, isLoading: coursesLoading } = useCollection(allDeptCoursesQuery);

  // Attendance Logs for history tracking
  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collection(db, "attendanceRecords"), 
      where("studentId", "==", user.uid),
      orderBy("timestamp", "desc")
    );
  }, [db, user?.uid]);

  const { data: attendanceLogs } = useCollection(attendanceQuery);

  // Camera Permission Effect
  useEffect(() => {
    if (isCameraOpened) {
      const getCameraPermission = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
          setHasCameraPermission(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          setHasCameraPermission(false);
          toast({
            variant: 'destructive',
            title: 'Camera Access Denied',
            description: 'Please enable camera permissions in your browser settings to use this app.',
          });
        }
      };
      getCameraPermission();
    } else {
      // Stop camera when closed
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    }
  }, [isCameraOpened, toast]);

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !sessionToken || !db || !studentProfile) return;
    setIsMarking(true);

    try {
      const sessionsRef = collection(db, "sessions");
      const q = query(sessionsRef, where("qrCodeValue", "==", sessionToken), limit(1));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        throw new Error("Invalid or expired session token.");
      }

      const sessionDoc = querySnapshot.docs[0];
      const sessionData = sessionDoc.data();

      if (new Date(sessionData.qrCodeExpiresAt) < new Date()) {
        throw new Error("This session token has expired.");
      }

      // Check if already marked
      const existingRef = query(
        collection(db, "attendanceRecords"),
        where("studentId", "==", user.uid),
        where("courseSessionId", "==", sessionDoc.id),
        limit(1)
      );
      const existingSnap = await getDocs(existingRef);
      if (!existingSnap.empty) {
        throw new Error("You have already marked attendance for this session.");
      }

      await addDoc(collection(db, "attendanceRecords"), {
        studentId: user.uid,
        studentName: studentProfile.name,
        courseSessionId: sessionDoc.id,
        courseId: sessionData.courseId,
        timestamp: new Date().toISOString(),
        status: "Present",
      });

      toast({
        title: "Attendance Recorded!",
        description: "You have been marked present for the session.",
      });
      setSessionToken("");
      setIsCameraOpened(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setIsMarking(false);
    }
  };

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push("/");
    });
  };

  if (profileLoading || (studentProfile && coursesLoading)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="text-muted-foreground animate-pulse font-medium">Loading your academic profile...</p>
      </div>
    );
  }

  // Filter courses based on current student profile
  const activeCourses = allCourses?.filter(c => 
    c.level === studentProfile?.level && c.semester === studentProfile?.semester
  ) || [];

  const pastCourses = allCourses?.filter(c => {
    const sLevel = parseInt(studentProfile?.level || "0");
    const cLevel = parseInt(c.level || "0");
    const sSem = parseInt(studentProfile?.semester || "0");
    const cSem = parseInt(c.semester || "0");

    return cLevel < sLevel || (cLevel === sLevel && cSem < sSem);
  }) || [];

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-headline font-bold text-primary">Student Portal</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
              <GraduationCap className="h-4 w-4" />
              <span>{studentProfile?.name}</span>
              <span>•</span>
              <Badge variant="secondary" className="font-bold">
                Level {studentProfile?.level} • Sem {studentProfile?.semester}
              </Badge>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Dialog onOpenChange={(open) => setIsCameraOpened(open)}>
              <DialogTrigger asChild>
                <Button size="lg" className="bg-primary text-white shadow-xl hover:shadow-2xl transition-all">
                  <ScanLine className="mr-2 h-5 w-5" /> Mark Attendance
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <form onSubmit={handleMarkAttendance}>
                  <DialogHeader>
                    <DialogTitle>Verify Session</DialogTitle>
                    <DialogDescription>
                      Point your camera at the lecturer's QR code or enter the session token.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-4 flex flex-col items-center gap-6">
                    {/* Video Scanner Container */}
                    <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden relative border-2 border-primary/20">
                      <video 
                        ref={videoRef} 
                        className="w-full h-full object-cover" 
                        autoPlay 
                        muted 
                        playsInline
                      />
                      {/* Overlay for scan guide */}
                      <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none flex items-center justify-center">
                         <div className="w-48 h-48 border-2 border-white/80 rounded-lg relative">
                            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-primary"></div>
                            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-primary"></div>
                            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-primary"></div>
                            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-primary"></div>
                            <div className="w-full h-1 bg-primary/40 absolute top-0 animate-bounce"></div>
                         </div>
                      </div>
                    </div>

                    {hasCameraPermission === false && (
                      <Alert variant="destructive">
                        <Camera className="h-4 w-4" />
                        <AlertTitle>Camera Access Required</AlertTitle>
                        <AlertDescription>
                          Please allow camera access to use the QR scanner. You can still use manual entry.
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="w-full space-y-2">
                      <Label htmlFor="token" className="text-xs text-muted-foreground uppercase tracking-widest text-center block">Manual Entry</Label>
                      <Input 
                        id="token"
                        placeholder="Enter Token (e.g. CSC101-12345)" 
                        className="text-center font-mono h-12"
                        value={sessionToken}
                        onChange={(e) => setSessionToken(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full h-12 text-lg" disabled={isMarking}>
                      {isMarking ? "Verifying..." : "Register Attendance"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Button variant="outline" size="lg" onClick={handleLogout} className="border-muted-foreground/20">
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </Button>
          </div>
        </header>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 md:w-[400px] h-11">
            <TabsTrigger value="active" className="flex items-center gap-2">
              <LayoutDashboard className="h-4 w-4" /> Active
            </TabsTrigger>
            <TabsTrigger value="past" className="flex items-center gap-2">
              <History className="h-4 w-4" /> History
            </TabsTrigger>
            <TabsTrigger value="logs" className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Activity
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeCourses.length === 0 ? (
                <Card className="col-span-full py-16 text-center border-dashed">
                  <CardContent className="space-y-4">
                    <BookOpen className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
                    <p className="text-muted-foreground font-medium">No courses found for Level {studentProfile?.level}, Semester {studentProfile?.semester}.</p>
                  </CardContent>
                </Card>
              ) : (
                activeCourses.map((course) => {
                  const courseAttendance = attendanceLogs?.filter(log => log.courseId === course.id).length || 0;
                  return (
                    <Card key={course.id} className="group hover:shadow-xl transition-all border-l-4 border-l-primary overflow-hidden">
                      <CardHeader className="pb-4">
                        <div className="flex justify-between items-start">
                          <Badge className="bg-primary/10 text-primary border-none text-[10px] font-bold uppercase tracking-wider">
                            Current
                          </Badge>
                          <Badge variant="outline" className="text-xs font-mono">
                            {course.courseCode}
                          </Badge>
                        </div>
                        <CardTitle className="mt-4 font-headline text-xl group-hover:text-primary transition-colors">
                          {course.name}
                        </CardTitle>
                        <CardDescription className="line-clamp-2 min-h-[40px] text-xs">
                          {course.description || "Core course module for this semester."}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0 border-t bg-muted/30 p-4">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>Total Attended</span>
                          </div>
                          <span className="font-bold text-primary">{courseAttendance} Sessions</span>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </TabsContent>

          <TabsContent value="past" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastCourses.length === 0 ? (
                <Card className="col-span-full py-16 text-center border-dashed">
                  <CardContent className="space-y-4">
                    <History className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
                    <p className="text-muted-foreground font-medium">No past academic history recorded yet.</p>
                  </CardContent>
                </Card>
              ) : (
                pastCourses.map((course) => {
                  const courseAttendance = attendanceLogs?.filter(log => log.courseId === course.id).length || 0;
                  return (
                    <Card key={course.id} className="opacity-80 hover:opacity-100 transition-opacity bg-muted/20">
                      <CardHeader className="pb-4">
                        <div className="flex justify-between items-start">
                          <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wider">
                            Level {course.level} • S{course.semester}
                          </Badge>
                          <span className="text-xs font-mono text-muted-foreground">{course.courseCode}</span>
                        </div>
                        <CardTitle className="mt-4 font-headline text-lg">{course.name}</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0 border-t p-4">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Final Attendance Record</span>
                          <span className="font-medium text-foreground">{courseAttendance} Sessions</span>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })
              )}
            </div>
          </TabsContent>

          <TabsContent value="logs" className="space-y-6">
            <Card className="shadow-sm border-none bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-xl font-headline flex items-center gap-2">
                   <CheckCircle2 className="h-5 w-5 text-green-500" />
                   Recent Attendance Activity
                </CardTitle>
                <CardDescription>View your most recent successful sign-ins.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {attendanceLogs && attendanceLogs.length > 0 ? (
                    attendanceLogs.map((log) => {
                      const course = allCourses?.find(c => c.id === log.courseId);
                      return (
                        <div key={log.id} className="p-5 flex items-center justify-between hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 bg-green-50 rounded-full flex items-center justify-center border border-green-100">
                              <CheckCircle2 className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                              <p className="font-bold text-sm text-foreground">{course?.name || "Academic Session"}</p>
                              <div className="flex items-center gap-2 text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">
                                <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                                <span>•</span>
                                <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                              </div>
                            </div>
                          </div>
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none shadow-none text-[10px] font-bold uppercase">
                            {log.status}
                          </Badge>
                        </div>
                      )
                    })
                  ) : (
                    <div className="p-20 text-center flex flex-col items-center gap-3">
                       <CheckCircle2 className="h-12 w-12 text-muted-foreground/20" />
                       <p className="text-muted-foreground font-medium italic">You haven't marked attendance for any sessions yet.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
