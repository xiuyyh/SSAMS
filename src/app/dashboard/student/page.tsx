"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { QrCode as QrIcon, MapPin, Clock, BookOpen, CheckCircle2, ScanLine, LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useFirestore, useCollection, useUser, useDoc, useMemoFirebase } from "@/firebase";
import { collection, query, where, addDoc, doc, getDocs, limit, collectionGroup, orderBy } from "firebase/firestore";
import { useRouter } from "next/navigation";

export default function StudentDashboard() {
  const { toast } = useToast();
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const [isScanning, setIsScanning] = useState(false);
  const [sessionToken, setSessionToken] = useState("");

  const studentDocRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, "students", user.uid);
  }, [db, user?.uid]);

  const { data: studentProfile } = useDoc(studentDocRef);

  // Courses Query with strict server-side filtering and sorting
  // GUARD: Only initiate query if student profile data is fully loaded
  const coursesQuery = useMemoFirebase(() => {
    if (!db || !studentProfile?.department || !studentProfile?.level || !studentProfile?.semester) return null;
    return query(
      collection(db, "courses"),
      where("department", "==", studentProfile.department),
      where("level", "==", studentProfile.level),
      where("semester", "==", studentProfile.semester),
      orderBy("name", "asc")
    );
  }, [db, studentProfile?.department, studentProfile?.level, studentProfile?.semester]);

  const { data: courses, isLoading: coursesLoading } = useCollection(coursesQuery);

  // Attendance Logs Query with collectionGroup and strict server-side sorting
  // GUARD: Only initiate query if user UID is available
  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return query(
      collectionGroup(db, "attendanceRecords"), 
      where("studentId", "==", user.uid),
      orderBy("timestamp", "desc")
    );
  }, [db, user?.uid]);

  const { data: attendanceLogs } = useCollection(attendanceQuery);

  const handleMarkAttendance = async (e: any) => {
    e.preventDefault();
    if (!user?.uid || !sessionToken || !db) return;
    setIsScanning(true);

    try {
      const courseIdFromToken = sessionToken.split('-')[0];
      if (!courseIdFromToken) throw new Error("Invalid session token format.");
      
      const sessionsRef = collection(db, `courses/${courseIdFromToken}/sessions`);
      
      // Verification query with strict server-side filtering and sorting
      const q = query(
        sessionsRef, 
        where("qrCodeValue", "==", sessionToken), 
        orderBy("sessionDate", "desc"),
        limit(1)
      );
      
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        throw new Error("Invalid or expired session token.");
      }

      const sessionDoc = querySnapshot.docs[0];
      const sessionData = sessionDoc.data();

      if (new Date(sessionData.qrCodeExpiresAt) < new Date()) {
        throw new Error("This QR code has expired.");
      }

      // Check if already marked
      const existingRef = query(
        collection(db, `courses/${courseIdFromToken}/sessions/${sessionDoc.id}/attendanceRecords`),
        where("studentId", "==", user.uid),
        limit(1)
      );
      const existingSnap = await getDocs(existingRef);
      if (!existingSnap.empty) {
        throw new Error("You have already marked attendance for this session.");
      }

      await addDoc(collection(db, `courses/${courseIdFromToken}/sessions/${sessionDoc.id}/attendanceRecords`), {
        studentId: user.uid,
        courseSessionId: sessionDoc.id,
        courseId: courseIdFromToken,
        timestamp: new Date().toISOString(),
        status: "Present",
        lecturerId: sessionData.lecturerId
      });

      toast({
        title: "Attendance Recorded!",
        description: "You have been marked present for the session.",
      });
      setSessionToken("");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleLogout = () => {
    auth.signOut().then(() => {
      router.push("/");
    });
  };

  if (coursesLoading) return <div className="flex items-center justify-center min-h-screen">Loading student portal...</div>;

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Student Portal</h1>
            <p className="text-muted-foreground">
              {studentProfile?.department} • Level {studentProfile?.level} • Semester {studentProfile?.semester}
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button size="lg" className="bg-primary text-white shadow-lg animate-pulse hover:animate-none">
                  <ScanLine className="mr-2 h-5 w-5" /> Mark Attendance
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleMarkAttendance}>
                  <DialogHeader>
                    <DialogTitle>Scan QR Code</DialogTitle>
                    <DialogDescription>
                      Point your camera at the lecturer's QR code or enter the session token.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-10 flex flex-col items-center gap-6">
                    <div className="w-64 h-64 border-2 border-dashed border-primary rounded-2xl flex items-center justify-center bg-accent/10 relative overflow-hidden">
                      <QrIcon size={80} className="text-primary opacity-40" />
                      <div className="absolute inset-0 border-2 border-primary animate-ping opacity-20 rounded-2xl"></div>
                      {isScanning && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <div className="h-1 w-full bg-primary absolute top-0 animate-bounce"></div>
                          <p className="font-bold text-primary">Verifying...</p>
                        </div>
                      )}
                    </div>
                    <div className="w-full space-y-2">
                      <p className="text-center text-xs text-muted-foreground uppercase tracking-widest">or enter manual token</p>
                      <Input 
                        placeholder="Enter Token (e.g. COURSEID-12345678)" 
                        className="text-center font-mono"
                        value={sessionToken}
                        onChange={(e) => setSessionToken(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full bg-primary" disabled={isScanning}>
                      {isScanning ? "Processing..." : "Submit Token"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </Button>
          </div>
        </header>

        <section className="space-y-4">
          <h2 className="text-xl font-headline font-bold">Your Registered Courses</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses?.length === 0 ? (
              <p className="text-muted-foreground italic col-span-full">No courses found for your department and level.</p>
            ) : (
              courses?.map((course) => {
                const courseAttendance = attendanceLogs?.filter(log => log.courseId === course.id).length || 0;
                const attendanceRate = courseAttendance > 0 ? 100 : 0;
                
                return (
                  <Card key={course.id} className="overflow-hidden hover:shadow-md transition-shadow">
                    <CardHeader className="bg-white">
                      <div className="flex justify-between items-start">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <BookOpen className="h-5 w-5 text-primary" />
                        </div>
                        <Badge variant="outline" className="text-primary border-primary">
                          {attendanceRate}% Attendance
                        </Badge>
                      </div>
                      <CardTitle className="mt-4 font-headline">{course.name}</CardTitle>
                      <CardDescription>{course.courseCode}</CardDescription>
                    </CardHeader>
                    <CardContent className="bg-secondary/20 pt-4">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Clock className="mr-2 h-4 w-4" /> Scheduled Sessions
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <MapPin className="mr-2 h-4 w-4" /> Academic Building
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter className="bg-white p-4 border-t">
                      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-primary h-full transition-all duration-1000" 
                          style={{ width: `${attendanceRate}%` }}
                        />
                      </div>
                    </CardFooter>
                  </Card>
                )
              })
            )}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline font-bold">Recent Activity</h2>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {attendanceLogs && attendanceLogs.length > 0 ? (
                  attendanceLogs.map((log) => (
                    <div key={log.id} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-full">
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">Attendance Logged</p>
                          <p className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                      <Badge className="bg-green-500 hover:bg-green-600">{log.status}</Badge>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-muted-foreground">No recent attendance records found.</div>
                )}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}