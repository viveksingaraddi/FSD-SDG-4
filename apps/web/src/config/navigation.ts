import type { UserRole } from '@fsd-sdg4/contracts';
import {
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Clock,
  CreditCard,
  FileCheck2,
  FileText,
  FolderOpen,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  Settings,
  Shield,
  Sparkles,
  UploadCloud,
  UserCheck,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean | undefined;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Platform Super Admin',
  SCHOOL_ADMIN: 'School Administrator',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  PARENT: 'Parent / Guardian',
};

export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  SUPER_ADMIN: [
    {
      id: 'overview',
      label: 'Platform Overview',
      to: '/super-admin',
      icon: LayoutDashboard,
      end: true,
    },
    { id: 'schools', label: 'Schools', to: '/super-admin/schools', icon: Building2 },
    {
      id: 'institution-requests',
      label: 'Institution Requests',
      to: '/super-admin/institution-requests',
      icon: FileCheck2,
    },
    { id: 'users', label: 'Platform Users', to: '/super-admin/users', icon: Users },
    { id: 'governance', label: 'Governance', to: '/super-admin/governance', icon: Shield },
    { id: 'settings', label: 'Settings', to: '/super-admin/settings', icon: Settings },
  ],
  SCHOOL_ADMIN: [
    { id: 'overview', label: 'School Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { id: 'onboarding', label: 'Setup Guide', to: '/admin/onboarding', icon: Sparkles },
    { id: 'academic', label: 'Academic Setup', to: '/admin/academic', icon: BookOpen },
    { id: 'staff', label: 'Staff & Teachers', to: '/admin/staff', icon: Users },
    { id: 'students', label: 'Students', to: '/admin/students', icon: GraduationCap },
    { id: 'bulk-import', label: 'Bulk Import', to: '/admin/bulk-import', icon: UploadCloud },
    { id: 'users', label: 'User Directory', to: '/admin/users', icon: UserCheck },
    { id: 'invitations', label: 'Invitations', to: '/admin/invitations', icon: UserPlus },
    { id: 'settings', label: 'Settings & Audit', to: '/admin/settings', icon: Settings },
  ],
  TEACHER: [
    { id: 'dashboard', label: 'Dashboard', to: '/teacher', icon: LayoutDashboard, end: true },
    { id: 'classes', label: 'My Classes', to: '/teacher/classes', icon: BookOpen },
    { id: 'students', label: 'My Students', to: '/teacher/students', icon: Users },
    { id: 'attendance', label: 'Attendance', to: '/teacher/attendance', icon: CalendarCheck },
    { id: 'assignments', label: 'Assignments', to: '/teacher/assignments', icon: ClipboardList },
    { id: 'grades', label: 'Examinations & Grades', to: '/teacher/grades', icon: GraduationCap },
    { id: 'timetable', label: 'Timetable', to: '/teacher/timetable', icon: Clock },
    { id: 'announcements', label: 'Announcements', to: '/teacher/announcements', icon: Bell },
    { id: 'messages', label: 'Messages', to: '/teacher/messages', icon: MessageSquare },
    { id: 'profile', label: 'My Profile', to: '/teacher/profile', icon: UserCheck },
    { id: 'settings', label: 'Settings', to: '/teacher/settings', icon: Settings },
  ],
  STUDENT: [
    { id: 'overview', label: 'Overview', to: '/student', icon: LayoutDashboard, end: true },
    { id: 'courses', label: 'My Courses', to: '/student/courses', icon: BookOpen },
    { id: 'assignments', label: 'Assignments', to: '/student/assignments', icon: ClipboardList },
    { id: 'assessments', label: 'Assessments', to: '/student/assessments', icon: FileText },
    { id: 'resources', label: 'Learning Resources', to: '/student/resources', icon: FolderOpen },
    { id: 'attendance', label: 'Attendance', to: '/student/attendance', icon: CalendarCheck },
    { id: 'progress', label: 'My Progress', to: '/student/progress', icon: GraduationCap },
    { id: 'announcements', label: 'Announcements', to: '/student/announcements', icon: Bell },
    { id: 'timetable', label: 'Timetable', to: '/student/timetable', icon: Clock },
    { id: 'support', label: 'Help & Support', to: '/student/support', icon: LifeBuoy },
    { id: 'settings', label: 'Settings', to: '/student/settings', icon: Settings },
  ],
  PARENT: [
    { id: 'overview', label: 'Family Overview', to: '/parent', icon: LayoutDashboard, end: true },
    { id: 'attendance', label: 'Attendance', to: '/parent/attendance', icon: CalendarCheck },
    { id: 'progress', label: 'Academic Progress', to: '/parent/progress', icon: GraduationCap },
    { id: 'assignments', label: 'Assignments', to: '/parent/assignments', icon: ClipboardList },
    { id: 'support', label: 'Support Plans', to: '/parent/support', icon: HeartHandshake },
    { id: 'messages', label: 'Messages', to: '/parent/messages', icon: MessageSquare },
    { id: 'calendar', label: 'Calendar', to: '/parent/calendar', icon: Calendar },
    { id: 'fees', label: 'Fees & Payments', to: '/parent/fees', icon: CreditCard },
    { id: 'documents', label: 'Documents', to: '/parent/documents', icon: FileText },
  ],
};

export interface NavGroup {
  id: string;
  label: string;
  itemIds: string[];
}

/** Sidebar groupings. Unknown items are appended to a final "More" group. */
export const ROLE_NAV_GROUPS: Record<UserRole, NavGroup[]> = {
  SUPER_ADMIN: [
    {
      id: 'platform',
      label: 'Platform',
      itemIds: ['overview', 'schools', 'institution-requests', 'platform-health'],
    },
    { id: 'operations', label: 'Operations', itemIds: ['users', 'governance', 'platform-health'] },
    { id: 'account', label: 'Account', itemIds: ['settings'] },
  ],
  SCHOOL_ADMIN: [
    { id: 'overview', label: 'Overview', itemIds: ['overview', 'onboarding'] },
    {
      id: 'academics',
      label: 'Academics',
      itemIds: ['academic', 'staff', 'students', 'bulk-import'],
    },
    { id: 'access', label: 'Access', itemIds: ['users', 'invitations'] },
    { id: 'account', label: 'Account', itemIds: ['settings'] },
  ],
  TEACHER: [
    {
      id: 'teaching',
      label: 'Teaching',
      itemIds: [
        'dashboard',
        'classes',
        'students',
        'attendance',
        'assignments',
        'grades',
        'timetable',
      ],
    },
    { id: 'communication', label: 'Communication', itemIds: ['announcements', 'messages'] },
    { id: 'account', label: 'Account', itemIds: ['profile', 'settings'] },
  ],
  STUDENT: [
    {
      id: 'learning',
      label: 'Learning',
      itemIds: ['overview', 'courses', 'assignments', 'assessments', 'resources'],
    },
    { id: 'progress', label: 'Progress', itemIds: ['attendance', 'progress', 'timetable'] },
    { id: 'support', label: 'Support', itemIds: ['announcements', 'support', 'settings'] },
  ],
  PARENT: [
    {
      id: 'family',
      label: 'Family',
      itemIds: ['overview', 'attendance', 'progress', 'assignments', 'support'],
    },
    { id: 'communication', label: 'Communication', itemIds: ['messages', 'calendar'] },
    { id: 'records', label: 'Records', itemIds: ['fees', 'documents'] },
  ],
};

export function getNavGroups(role: UserRole): Array<NavGroup & { items: NavItem[] }> {
  const items = ROLE_NAV_ITEMS[role] ?? [];
  const byId = new Map(items.map((item) => [item.id, item]));
  const grouped = new Set<string>();
  const groups: Array<NavGroup & { items: NavItem[] }> = [];

  for (const group of ROLE_NAV_GROUPS[role] ?? []) {
    const groupItems: NavItem[] = [];
    for (const id of group.itemIds) {
      const item = byId.get(id);
      if (!item) continue;
      groupItems.push(item);
      grouped.add(id);
    }
    if (groupItems.length > 0) groups.push({ ...group, items: groupItems });
  }

  const leftovers = items.filter((item) => !grouped.has(item.id));
  if (leftovers.length > 0) {
    groups.push({
      id: 'more',
      label: 'More',
      itemIds: leftovers.map((item) => item.id),
      items: leftovers,
    });
  }

  return groups;
}
