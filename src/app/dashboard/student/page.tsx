"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { QrCode as QrIcon, MapPin, Clock, BookOpen, CheckCircle2, ScanLine } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

interface Course {
  id: string;
  name: string;
  lecturer: string;
  attendanceRate: number;
}

export default function StudentDashboard() {
  const { toast } = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [courses] = useState<Course[]>([
    { id: "c1", name: "Introduction to Algorithms", lecturer: "Dr. Smith", attendanceRate: 85 },
    { id: "c2", name: "Digital Logic Design", lecturer: "Prof. Ada", attendanceRate: 92 },
  ]);

  const handleMarkAttendance = (e: any) => {
    e.preventDefault();
    setIsScanning(true);
    setTimeout(() => {
      setIsScanning(false);
      toast({
        title: "Attendance Recorded!",
        description: "You have been marked present for the session.",
      });
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Student Portal</h1>
            <p className="text-muted-foreground">Computer Science • Level 200 • Semester 1</p>
          </div>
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
                    <Input placeholder="Enter Token (e.g. ALG-10-OCT)" className="text-center font-mono" />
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
        </header>

        <section className="space-y-4">
          <h2 className="text-xl font-headline font-bold">Your Registered Courses</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses.map((course) => (
              <Card key={course.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardHeader className="bg-white">
                  <div className="flex justify-between items-start">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <BookOpen className="h-5 w-5 text-primary" />
                    </div>
                    <Badge variant="outline" className="text-primary border-primary">
                      {course.attendanceRate}% Attendance
                    </Badge>
                  </div>
                  <CardTitle className="mt-4 font-headline">{course.name}</CardTitle>
                  <CardDescription>{course.lecturer}</CardDescription>
                </CardHeader>
                <CardContent className="bg-secondary/20 pt-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Clock className="mr-2 h-4 w-4" /> Mondays 10:00 AM - 12:00 PM
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <MapPin className="mr-2 h-4 w-4" /> Lecture Theatre B
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="bg-white p-4 border-t">
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-primary h-full transition-all duration-1000" 
                      style={{ width: `${course.attendanceRate}%` }}
                    />
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline font-bold">Recent Activity</h2>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {[
                  { course: "Introduction to Algorithms", date: "Today, 10:15 AM", status: "Present" },
                  { course: "Digital Logic Design", date: "Yesterday, 02:30 PM", status: "Present" },
                  { course: "Introduction to Algorithms", date: "Oct 8, 10:05 AM", status: "Present" },
                ].map((log, i) => (
                  <div key={i} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-green-100 rounded-full">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{log.course}</p>
                        <p className="text-xs text-muted-foreground">{log.date}</p>
                      </div>
                    </div>
                    <Badge className="bg-green-500 hover:bg-green-600">Present</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}