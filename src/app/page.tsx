import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { GraduationCap, QrCode, BookOpen, ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white/50 backdrop-blur-md sticky top-0 z-50">
        <Link className="flex items-center justify-center" href="/">
          <QrCode className="h-6 w-6 text-primary" />
          <span className="ml-2 text-xl font-headline font-bold text-primary">ScanAttend Pro</span>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6">
          <Link className="text-sm font-medium hover:text-primary transition-colors" href="/login">
            Log In
          </Link>
          <Link href="/signup">
            <Button size="sm" className="bg-primary text-white">Get Started</Button>
          </Link>
        </nav>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 px-4">
          <div className="container mx-auto">
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="space-y-2">
                <h1 className="text-4xl font-headline font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl/none text-primary">
                  The Future of Academic <br /> Attendance is Here
                </h1>
                <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl font-body">
                  Secure, simple, and streamlined. ScanAttend Pro uses dynamic QR technology to make student attendance effortless for both lecturers and students.
                </p>
              </div>
              <div className="space-x-4">
                <Link href="/signup">
                  <Button size="lg" className="px-8 bg-primary">Create Account</Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline" className="px-8 border-primary text-primary hover:bg-primary/10">Log In</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
        <section className="w-full py-12 md:py-24 lg:py-32 bg-white/40">
          <div className="container mx-auto px-4">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col items-center space-y-4 text-center p-6 rounded-xl bg-white shadow-sm border border-border/50">
                <div className="p-3 bg-primary/10 rounded-full">
                  <ShieldCheck className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-headline font-bold">Secure Verification</h3>
                <p className="text-muted-foreground">Dynamic QR codes ensure that only students physically present in the session can mark attendance.</p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center p-6 rounded-xl bg-white shadow-sm border border-border/50">
                <div className="p-3 bg-accent/20 rounded-full">
                  <GraduationCap className="h-8 w-8 text-accent-foreground" />
                </div>
                <h3 className="text-xl font-headline font-bold">Smart Filtering</h3>
                <p className="text-muted-foreground">Students only see courses relevant to their specific department, level, and semester.</p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center p-6 rounded-xl bg-white shadow-sm border border-border/50">
                <div className="p-3 bg-primary/10 rounded-full">
                  <BookOpen className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-headline font-bold">Full Oversight</h3>
                <p className="text-muted-foreground">Lecturers manage their own courses and track student attendance in real-time with AI summaries.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t bg-white">
        <p className="text-xs text-muted-foreground">© 2024 ScanAttend Pro. All rights reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link className="text-xs hover:underline underline-offset-4" href="#">Terms of Service</Link>
          <Link className="text-xs hover:underline underline-offset-4" href="#">Privacy</Link>
        </nav>
      </footer>
    </div>
  );
}