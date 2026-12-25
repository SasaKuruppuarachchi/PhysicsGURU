/**
 * "Ask a teacher" (D77): types, limits and safety checks shared by the app (src/ask) and the
 * server (server/ask.ts), so both sides refuse the same things. Pure TypeScript.
 */

import type { Result } from '../progress/levels.ts';

export type Role = 'admin' | 'teacher' | 'student';
export type QuestionStatus = 'waiting' | 'published' | 'declined' | 'hidden' | 'removed';
export const DECLINE_REASONS = ['duplicate', 'unclear', 'personal', 'offtopic'] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];
export const REPORT_REASONS = ['unsafe', 'personal', 'wrong'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const ASK_LIMITS = {
  question: 500,
  answer: 1500,
  feedback: 600,
  /** results in one call, and kept for one student */
  resultsPerCall: 25,
  results: 500,
  /** students in the admin's list, the latest accounts first */
  adminStudents: 1000,
  username: 20,
  field: 80,
  password: 100,
  passwordMin: 10,
  /** the admin sees everything: a longer one */
  adminPasswordMin: 14,
  pin: 6,
  /** unanswered questions one student may have, and questions in 24 hours */
  waiting: 5,
  daily: 10,
  /** codes for students under 16: letters, unused ones a teacher may have, days until they expire */
  inviteCode: 8,
  invites: 60,
  inviteDays: 14,
  body: 8000,
} as const;

/** The National Child Protection Authority's child helpline. */
export const HELPLINE = '1929';

export interface Me {
  id: string;
  role: Role;
  username: string;
  status: 'pending' | 'active' | 'blocked';
  /** student: the class, if any */
  classStatus?: 'pending' | 'active';
  teacherName?: string;
  /** teacher: the admin lets them accept and reject new teachers (D93) */
  canAccept?: boolean;
  /** student: results finished from this time on go to the teacher; null: nothing is shared */
  shareFrom?: string | null;
  /** student: the admin has closed asking for now */
  paused?: boolean;
  /** student: feedback not read yet */
  newFeedback?: number;
  /** the one switch for asking and "I have this doubt too" */
  canAsk: boolean;
}

/** A question as everyone sees it: nothing about who asked. */
export interface PublicQuestion {
  id: string;
  exp: string;
  stage: string | null;
  step: number | null;
  text: string;
  answer: string | null;
  votes: number;
  voted: boolean;
}

export interface MyQuestion {
  id: string;
  exp: string;
  step: number | null;
  text: string;
  status: QuestionStatus;
  publicText: string | null;
  answer: string | null;
  reason: DeclineReason | null;
  votes: number;
  createdAt: string;
}

export interface TeacherQuestion extends MyQuestion {
  /** null: the student deleted the account */
  student: string | null;
  urgent: boolean;
  reports: ReportReason[];
}

export interface StudentRow {
  id: string;
  username: string;
  classStatus: 'pending' | 'active';
  under16: boolean;
  /** shared results; null: the student does not share */
  results: number | null;
  /** when the latest one was finished */
  last: string | null;
}

/** From the teacher to one student; the admin can read all of it. */
export interface Feedback {
  id: string;
  teacher: string;
  good: string;
  next: string;
  createdAt: string;
  seen: boolean;
  reported: boolean;
}

export interface StudentView {
  results: Result[];
  feedback: Feedback[];
}

/** A student as the admin sees one (D91): the results only of a student who shares them. */
export interface AdminStudent extends Omit<StudentRow, 'classStatus'> {
  /** null: in no class now */
  classStatus: 'pending' | 'active' | null;
  teacher: string | null;
  /** the day the account was made */
  joined: string;
}

/** All shared results of one practical together. */
export interface PracticalStats {
  exp: string;
  students: number;
  results: number;
  exams: number;
  /** mean score 0..1 of each skill the practical has */
  skills: Result['scores'];
}

export interface AdminStudents {
  /** students who finished a practical in the last 7 days */
  active: number;
  practicals: PracticalStats[];
  students: AdminStudent[];
}

export interface AdminFeedback extends Feedback {
  student: string;
}

/** A one-time code for a student under 16, not used yet. */
export interface InviteRow {
  code: string;
  expires: string;
}

/** Somebody who wants to teach here, with what is needed to check who it is. */
export interface Applicant {
  id: string;
  username: string;
  fullName: string;
  school: string;
  contact: string;
}

export interface TeacherHome {
  code: string;
  invites: InviteRow[];
  students: StudentRow[];
  questions: TeacherQuestion[];
  /** null: this teacher may not accept teachers */
  applicants: Applicant[] | null;
}

export interface TeacherRow extends Applicant {
  status: 'pending' | 'active' | 'blocked';
  /** may accept and reject new teachers (D93) */
  canAccept: boolean;
  students: number;
  /** questions nobody has read yet, and since when */
  waiting: number;
  oldest: string | null;
  /** in the last 30 days */
  answered: number;
  feedback: number;
  /** the day of the last sign-in */
  lastDay: string | null;
}

/** A step many students ask about. */
export interface StuckRow {
  exp: string;
  step: number | null;
  questions: number;
  votes: number;
}

export interface LogRow {
  at: string;
  actor: string;
  action: string;
  target: string | null;
  detail: string | null;
}

export interface AdminHome {
  /** asking is closed for everybody */
  paused: boolean;
  /** `asked` and `answered`: in the last 30 days */
  totals: { students: number; asked: number; answered: number; sharing: number };
  stuck: StuckRow[];
  teachers: TeacherRow[];
  /** reported or urgent questions of every class */
  questions: TeacherQuestion[];
  /** the latest feedback of every teacher, reported first */
  feedback: AdminFeedback[];
  log: LogRow[];
}

const PHONE = [
  // 0771234567, 077 123 4567, 077-1234567, +94 77 123 4567, 077.123.4567
  /(?<![\d.])(?:\+?94[\s-]?|0)\d{2}[\s-]?\d{3}[\s-]?\d{4}(?!\d)/,
  /(?<![\d.])0\d{2}[\s-]\d{2}[\s-]\d{2}[\s-]\d{3}(?!\d)/,
  /(?<![\d.])0\d{2}\.\d{3}\.\d{4}(?!\d)/,
];
const LINK =
  /https?:\/\/|www\.|(?<![\w.])[a-z0-9-]*[a-z][a-z0-9-]*\.(com|lk|net|org|me|io|gg|app|link)(?![a-z0-9])/i;
const HANDLE = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(^|\s)@[a-z0-9_.]{3,}/i;
const SOCIAL =
  /\b(whats\s?app|telegram|insta(gram)?|facebook|fb|messenger|tik\s?tok|snap\s?chat|discord|viber)\b|වට්ස්?\s?ඇප්|වට්සැප්|ටෙලිග්‍?රෑම්|ෆේස්බුක්|ඉන්ස්ටා|වයිබර්|ටික්\s?ටොක්/i;

/** A way to reach somebody outside the board. The teacher's own check comes on top of this. */
export function findContact(text: string): 'phone' | 'link' | 'social' | null {
  if (PHONE.some((p) => p.test(text))) return 'phone';
  if (LINK.test(text) || HANDLE.test(text)) return 'link';
  if (SOCIAL.test(text)) return 'social';
  return null;
}

const URGENT =
  /suicid|kill(ing)? (myself|himself|herself)|self.?harm|want to die|\babus(e|ed|ing)\b|molest|\braped?\b|සියදිවි|මැරෙන්න|මරා\s?ගන්න|අතවර|හිරිහැර/i;

/**
 * Words that may mean a child is in danger. Such a question goes to the top of the teacher's list
 * and to the admin, and the student is shown the helpline. A word list misses a lot: it is an
 * extra, not the safeguard.
 */
export const looksUrgent = (text: string): boolean => URGENT.test(text);

/** How a username is compared: no difference by case, spaces or invisible joiners. */
export const usernameKey = (name: string): string =>
  name
    .normalize('NFKC')
    .replace(/[‌‍\s]+/g, '')
    .toLowerCase();

export function badUsername(name: string): boolean {
  return (
    name.length > ASK_LIMITS.username ||
    !/^[\p{L}\p{M}\p{N}_\- ‍]+$/u.test(name) ||
    usernameKey(name).length < 3 ||
    findContact(name) !== null ||
    /\d{6}/.test(name)
  );
}

/** Six digits, not all the same and not a run such as 123456. */
export function badPin(pin: string): boolean {
  if (!/^\d{6}$/.test(pin)) return true;
  const steps = new Set([...pin].slice(1).map((d, i) => Number(d) - Number(pin[i])));
  return steps.size === 1 && [0, 1, -1].includes([...steps][0]!);
}

/** As typed by hand: any case, with or without the dash. */
export const classCodeKey = (code: string): string => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
