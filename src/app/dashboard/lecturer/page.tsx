"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Calendar, QrCode as QrIcon, Settings, BarChart3, ArrowRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { lecturerAttendanceSummary } from "@/ai/flows/lecturer-attendance-summary";

interface Course {
  id: string;
  name: string;
  dept: string;
  level: string;
  semester: string;
  studentsCount: number;
}

export default function LecturerDashboard() {
  const [courses, setCourses] = useState<Course[]>([
    { id: "course-123", name: "Introduction to Algorithms", dept: "cs", level: "200", semester: "1", studentsCount: 45 },
    { id: "course-456", name: "Operating Systems", dept: "cs", level: "300", semester: "2", studentsCount: 38 },
  ]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [activeTab, setActiveTab] = useState("courses");

  const handleCreateCourse = (e: any) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newCourse: Course = {
      id: `course-${Math.random().toString(36).substr(2, 9)}`,
      name: formData.get("name") as string,
      dept: "cs", // Assuming lecturer's dept
      level: formData.get("level") as string,
      semester: formData.get("semester") as string,
      studentsCount: 0,
    };
    setCourses([...courses, newCourse]);
  };

  const fetchSummary = async (cid: string) => {
    setAiSummary("Analyzing attendance data...");
    try {
      const res = await lecturerAttendanceSummary({ courseId: cid });
      setAiSummary(res.summary);
    } catch (e) {
      setAiSummary("Failed to generate summary.");
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-headline font-bold text-primary">Lecturer Portal</h1>
            <p className="text-muted-foreground">Manage your courses and track attendance</p>
          </div>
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
                          <SelectItem value="100">100</SelectItem>
                          <SelectItem value="200">200</SelectItem>
                          <SelectItem value="300">300</SelectItem>
                          <SelectItem value="400">400</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="semester">Target Semester</Label>
                      <Select name="semester" required>
                        <SelectTrigger><SelectValue placeholder="Semester" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1st</SelectItem>
                          <SelectItem value="2">2nd</SelectItem>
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
        </header>

        <Tabs defaultValue="courses" value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="bg-white/50 backdrop-blur-sm">
            <TabsTrigger value="courses">My Courses</TabsTrigger>
            <TabsTrigger value="sessions">Manage Sessions</TabsTrigger>
          </TabsList>

          <TabsContent value="courses" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map((course) => (
                <Card key={course.id} className="group hover:shadow-lg transition-all border-l-4 border-l-primary">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <Badge variant="secondary" className="mb-2 uppercase text-[10px] tracking-wider font-bold bg-accent/20 text-accent-foreground">
                        {course.dept} • Level {course.level}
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
                      {course.studentsCount} Students Registered
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1 text-primary border-primary hover:bg-primary/5"
                        onClick={() => {
                          setSelectedCourseId(course.id);
                          setActiveTab("sessions");
                          fetchSummary(course.id);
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
                      <Button 
                        className="w-full bg-white text-primary hover:bg-secondary font-bold"
                        onClick={() => setIsGeneratingQr(true)}
                        disabled={isGeneratingQr}
                      >
                        {isGeneratingQr ? "Active Session..." : "Generate QR Code"}
                      </Button>
                      {isGeneratingQr && (
                        <div className="p-4 bg-white rounded-lg flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-300">
                          <div className="w-48 h-48 bg-gray-100 flex items-center justify-center border-2 border-primary rounded-md p-2">
                             <QrIcon className="h-40 w-40 text-primary" />
                          </div>
                          <p className="text-xs text-primary font-bold text-center">Session Code: ALG-10-OCT<br/>Expires in 15:00</p>
                          <Button variant="outline" size="sm" className="w-full text-destructive border-destructive" onClick={() => setIsGeneratingQr(false)}>End Session</Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg font-headline flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        AI Attendance Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground italic">
                        {aiSummary || "Select a course to see insights."}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div className="lg:col-span-2 space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-headline">Student Roster</CardTitle>
                      <CardDescription>Students eligible for {courses.find(c => c.id === selectedCourseId)?.name}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="divide-y">
                        {[
                          { name: "Alice Johnson", id: "ST-001", status: "Present" },
                          { name: "Bob Williams", id: "ST-002", status: "Absent" },
                          { name: "Charlie Brown", id: "ST-003", status: "Present" },
                          { name: "David Lee", id: "ST-004", status: "Present" },
                        ].map((student) => (
                          <div key={student.id} className="py-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center font-bold text-primary">
                                {student.name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium">{student.name}</p>
                                <p className="text-xs text-muted-foreground">{student.id}</p>
                              </div>
                            </div>
                            <Badge variant={student.status === "Present" ? "default" : "outline"} className={student.status === "Present" ? "bg-green-500 hover:bg-green-600" : "text-muted-foreground"}>
                              {student.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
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