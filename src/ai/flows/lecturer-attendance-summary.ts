'use server';
/**
 * @fileOverview Provides an AI-generated summary of attendance patterns for a given course.
 *
 * - lecturerAttendanceSummary - A function that generates an attendance summary for a course.
 * - LecturerAttendanceSummaryInput - The input type for the lecturerAttendanceSummary function.
 * - LecturerAttendanceSummaryOutput - The return type for the lecturerAttendanceSummary function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const LecturerAttendanceSummaryInputSchema = z.object({
  courseId: z.string().describe('The unique identifier of the course.'),
});
export type LecturerAttendanceSummaryInput = z.infer<typeof LecturerAttendanceSummaryInputSchema>;

const LecturerAttendanceSummaryOutputSchema = z.object({
  summary: z.string().describe('An AI-generated summary of attendance patterns and key observations.'),
});
export type LecturerAttendanceSummaryOutput = z.infer<typeof LecturerAttendanceSummaryOutputSchema>;

// Mock data storage
const mockAttendanceRecords: Record<string, Array<{ studentName: string; date: string; attended: boolean }>> = {
  'course-123': [
    { studentName: 'Alice Johnson', date: '2023-10-01', attended: true },
    { studentName: 'Bob Williams', date: '2023-10-01', attended: true },
    { studentName: 'Charlie Brown', date: '2023-10-01', attended: false }, // Absent
    { studentName: 'Alice Johnson', date: '2023-10-08', attended: true },
    { studentName: 'Bob Williams', date: '2023-10-08', attended: false }, // Absent
    { studentName: 'Charlie Brown', date: '2023-10-08', attended: true },
    { studentName: 'Alice Johnson', date: '2023-10-15', attended: true },
    { studentName: 'Bob Williams', date: '2023-10-15', attended: true },
    { studentName: 'Charlie Brown', date: '2023-10-15', attended: false }, // Absent
    { studentName: 'David Lee', date: '2023-10-01', attended: true },
    { studentName: 'David Lee', date: '2023-10-08', attended: true },
    { studentName: 'David Lee', date: '2023-10-15', attended: true },
  ],
  'course-456': [
    { studentName: 'Eve Davis', date: '2023-11-01', attended: true },
    { studentName: 'Eve Davis', date: '2023-11-08', attended: true },
  ],
  // No attendance for 'course-789'
};

// Mock function to simulate fetching attendance records from a database
async function getAttendanceRecordsForCourse(courseId: string): Promise<Array<{ studentName: string; date: string; attended: boolean }>> {
  // In a real application, this would fetch data from Firebase or another backend.
  return Promise.resolve(mockAttendanceRecords[courseId] || []);
}

const LecturerAttendancePromptInputSchema = z.object({
  courseId: z.string().describe('The unique identifier of the course.'),
  courseName: z.string().optional().describe('The name of the course, if available.'),
  attendanceRecords: z.array(z.object({
    studentName: z.string().describe('The name of the student.'),
    date: z.string().describe('The date of the attendance session in YYYY-MM-DD format.'),
    attended: z.boolean().describe('True if the student attended, false otherwise.'),
  })).describe('A list of attendance records for the course.'),
});

const lecturerAttendanceSummaryPrompt = ai.definePrompt({
  name: 'lecturerAttendanceSummaryPrompt',
  input: { schema: LecturerAttendancePromptInputSchema },
  output: { schema: LecturerAttendanceSummaryOutputSchema },
  prompt: `You are an AI assistant specialized in analyzing student attendance data.\nYour goal is to provide a concise, insightful summary of attendance patterns for the course "{{courseName}}" (ID: {{courseId}}).\nAnalyze the provided attendance records and highlight key observations, trends, consistent absences, or high participation.\n\nHere are the attendance records:\n{{#if attendanceRecords}}\n{{#each attendanceRecords}}\n- Student: {{this.studentName}}, Date: {{this.date}}, Attended: {{this.attended}}\n{{/each}}\n{{else}}\nNo attendance records are available for this course.\n{{/if}}\n\nBased on the above, provide a summary of attendance patterns and key observations, including trends like consistent absences or high participation. If there are no records, state that no analysis can be performed.`,
});

const lecturerAttendanceSummaryFlow = ai.defineFlow(
  {
    name: 'lecturerAttendanceSummaryFlow',
    inputSchema: LecturerAttendanceSummaryInputSchema,
    outputSchema: LecturerAttendanceSummaryOutputSchema,
  },
  async (input) => {
    // In a real application, you would fetch the course name from your database
    // using the courseId. For this mock, we'll construct a simple name.
    const courseName = `Course ${input.courseId.split('-')[1]}`;
    const attendanceRecords = await getAttendanceRecordsForCourse(input.courseId);

    const promptInput = {
      courseId: input.courseId,
      courseName: courseName,
      attendanceRecords: attendanceRecords,
    };

    const { output } = await lecturerAttendanceSummaryPrompt(promptInput);
    return output!;
  }
);

export async function lecturerAttendanceSummary(input: LecturerAttendanceSummaryInput): Promise<LecturerAttendanceSummaryOutput> {
  return lecturerAttendanceSummaryFlow(input);
}
