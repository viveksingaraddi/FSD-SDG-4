import { Download, Printer } from 'lucide-react';
import type { ChildAcademicReportDto } from '@fsd-sdg4/contracts';
import { Badge, Button, Heading, Modal, Text } from '@/components/ui';

export interface ReportCardModalProps {
  open: boolean;
  onClose: () => void;
  report: ChildAcademicReportDto | null;
  activeTerm: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildReportCardHtml(report: ChildAcademicReportDto, activeTerm: string): string {
  const subjectRows = report.subjects
    .map((subj) => {
      const examsText =
        subj.assessments.length === 0
          ? 'No published exams'
          : subj.assessments
              .map(
                (a) =>
                  `${escapeHtml(a.title)} (${escapeHtml(a.term)}): ${a.score}/${a.maxMarks} (${a.percentage}% · ${escapeHtml(a.gradeLetter ?? '—')})`,
              )
              .join('<br/>');
      const remarksText = subj.assessments
        .map((a) => a.feedback)
        .filter((f): f is string => Boolean(f))
        .map(escapeHtml)
        .join(' | ');

      return `
        <tr>
          <td><strong>${escapeHtml(subj.subjectName)}</strong><br/><small>${escapeHtml(subj.subjectCode)} · ${escapeHtml(subj.teacherName)}</small></td>
          <td>${subj.weightedAveragePercentage !== null ? `${subj.weightedAveragePercentage}%` : '—'}</td>
          <td>${escapeHtml(subj.overallGradeLetter ?? '—')}</td>
          <td>${subj.assignmentCompletionRate}%</td>
          <td>${examsText}</td>
          <td>${remarksText || '—'}</td>
        </tr>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Report Card - ${escapeHtml(report.studentName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 32px; line-height: 1.5; }
    h1, h2 { margin: 0 0 8px; }
    .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 16px 0; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 600; }
    .footer { margin-top: 24px; font-size: 12px; color: #64748b; }
  </style>
</head>
<body>
  <h1>${escapeHtml(report.schoolName)} — Official Academic Report Card</h1>
  <p>Published Examination &amp; Coursework Summary (${escapeHtml(activeTerm === 'ALL' ? 'All Terms' : activeTerm)})</p>
  <div class="meta">
    <div><strong>Student Name:</strong> ${escapeHtml(report.studentName)}</div>
    <div><strong>Student ID:</strong> ${escapeHtml(report.studentIdNumber)}</div>
    <div><strong>Class &amp; Section:</strong> ${escapeHtml(report.className)} · ${escapeHtml(report.sectionName)}</div>
    <div><strong>Academic Year:</strong> ${escapeHtml(report.academicYearName)}</div>
    <div><strong>Overall Weighted Average:</strong> ${report.overallAveragePercentage !== null ? `${report.overallAveragePercentage}%` : 'Pending'}</div>
    <div><strong>Overall Grade:</strong> ${escapeHtml(report.overallGradeLetter ?? '—')}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Subject &amp; Teacher</th>
        <th>Weighted Avg</th>
        <th>Grade</th>
        <th>Assignment Completion</th>
        <th>Published Examinations</th>
        <th>Authorized Teacher Remarks</th>
      </tr>
    </thead>
    <tbody>${subjectRows}</tbody>
  </table>
  <p class="footer">Generated on ${escapeHtml(new Date(report.generatedAt).toLocaleString())}. Contains only published examination results and parent-authorized feedback.</p>
</body>
</html>`;
}

function buildReportCardCsv(report: ChildAcademicReportDto): string {
  const header = [
    'Subject',
    'Code',
    'Teacher',
    'Assessment',
    'Term',
    'Date',
    'Score',
    'Max Marks',
    'Percentage',
    'Grade',
    'Teacher Remark',
  ];
  const rows: string[][] = [header];
  for (const subj of report.subjects) {
    if (subj.assessments.length === 0) {
      rows.push([
        subj.subjectName,
        subj.subjectCode,
        subj.teacherName,
        'No published assessments',
        '—',
        '—',
        '—',
        '—',
        '—',
        subj.overallGradeLetter ?? '—',
        '',
      ]);
      continue;
    }
    for (const asm of subj.assessments) {
      rows.push([
        subj.subjectName,
        subj.subjectCode,
        subj.teacherName,
        asm.title,
        asm.term,
        asm.assessmentDate,
        String(asm.score),
        String(asm.maxMarks),
        `${asm.percentage}%`,
        asm.gradeLetter ?? '—',
        asm.feedback ?? '',
      ]);
    }
  }
  return rows
    .map((r) => r.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
    .join('\n');
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportCardModal({ open, onClose, report, activeTerm }: ReportCardModalProps) {
  if (!report) return null;

  const safeSlug = report.studentName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Academic Report Card"
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={() =>
                triggerDownload(
                  `report-card-${safeSlug}.html`,
                  buildReportCardHtml(report, activeTerm),
                  'text/html;charset=utf-8',
                )
              }
            >
              Download Report Card (.html)
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={() =>
                triggerDownload(
                  `transcript-${safeSlug}.csv`,
                  buildReportCardCsv(report),
                  'text/csv;charset=utf-8',
                )
              }
            >
              Download CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Printer className="h-3.5 w-3.5" />}
              onClick={() => window.print()}
            >
              Print / Save PDF
            </Button>
          </div>
          <Button variant="primary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Heading level={3} size="h3">
                {report.schoolName}
              </Heading>
              <Text variant="small" className="mt-0.5">
                Official Published Progress Report ·{' '}
                {activeTerm === 'ALL' ? 'All Terms' : activeTerm}
              </Text>
            </div>
            {report.overallGradeLetter && (
              <Badge variant="brand">
                Overall: {report.overallAveragePercentage}% ({report.overallGradeLetter})
              </Badge>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-[var(--color-text-muted)]">Student</dt>
              <dd className="font-semibold text-[var(--color-text-primary)]">
                {report.studentName}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-muted)]">Student ID</dt>
              <dd className="font-mono font-semibold text-[var(--color-text-primary)]">
                {report.studentIdNumber}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-muted)]">Class / Section</dt>
              <dd className="font-semibold text-[var(--color-text-primary)]">
                {report.className} · {report.sectionName}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-muted)]">Academic Year</dt>
              <dd className="font-semibold text-[var(--color-text-primary)]">
                {report.academicYearName}
              </dd>
            </div>
          </dl>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--color-border-default)] text-[var(--color-text-muted)]">
                <th className="py-2 pr-3 font-semibold">Subject</th>
                <th className="py-2 pr-3 font-semibold">Teacher</th>
                <th className="py-2 pr-3 font-semibold">Published Exams</th>
                <th className="py-2 pr-3 font-semibold">Avg %</th>
                <th className="py-2 font-semibold">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-default)]">
              {report.subjects.map((subj) => (
                <tr key={subj.courseOfferingId}>
                  <td className="py-2.5 pr-3 font-semibold text-[var(--color-text-primary)]">
                    {subj.subjectName}
                    <span className="block font-normal text-[var(--color-text-muted)]">
                      {subj.subjectCode}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--color-text-secondary)]">
                    {subj.teacherName}
                  </td>
                  <td className="py-2.5 pr-3">{subj.assessments.length}</td>
                  <td className="py-2.5 pr-3 font-medium">
                    {subj.weightedAveragePercentage !== null
                      ? `${subj.weightedAveragePercentage}%`
                      : '—'}
                  </td>
                  <td className="py-2.5">
                    {subj.overallGradeLetter ? (
                      <Badge variant="brand">{subj.overallGradeLetter}</Badge>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
