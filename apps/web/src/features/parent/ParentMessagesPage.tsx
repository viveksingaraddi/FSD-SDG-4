import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Search, Send } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Heading,
  Input,
  Select,
  Skeleton,
  Text,
  useToast,
} from '@/components/ui';
import { fetchChildMessages, fetchLinkedChildren, sendChildMessage } from './parentApi';

export function ParentMessagesPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [teacherUserId, setTeacherUserId] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');

  const childrenQuery = useQuery({
    queryKey: ['parent', 'children'],
    queryFn: ({ signal }) => fetchLinkedChildren(signal),
  });

  const children = childrenQuery.data ?? [];
  const activeStudentId = selectedStudentId || children[0]?.id || '';

  const messagesQuery = useQuery({
    queryKey: ['parent', 'messages', activeStudentId],
    queryFn: ({ signal }) => fetchChildMessages(activeStudentId, signal),
    enabled: Boolean(activeStudentId),
  });

  const teachers = messagesQuery.data?.teachers ?? [];
  const messages = messagesQuery.data?.messages ?? [];
  const activeTeacherUserId = teacherUserId || teachers[0]?.teacherUserId || '';

  const sendMutation = useMutation({
    mutationFn: () =>
      sendChildMessage(activeStudentId, {
        teacherUserId: activeTeacherUserId,
        subject: subject.trim(),
        body: body.trim(),
      }),
    onSuccess: () => {
      setSubject('');
      setBody('');
      void queryClient.invalidateQueries({ queryKey: ['parent', 'messages', activeStudentId] });
      showToast({
        title: 'Message Sent',
        description: 'Your message has been delivered to the teacher.',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Failed to send message',
        description:
          err instanceof Error ? err.message : 'Please check your message and try again.',
        variant: 'danger',
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeTeacherUserId || !subject.trim() || !body.trim()) return;
    sendMutation.mutate();
  };

  const filteredMessages = messages.filter((m) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      m.subject.toLowerCase().includes(q) ||
      m.body.toLowerCase().includes(q) ||
      m.recipientName.toLowerCase().includes(q) ||
      m.senderName.toLowerCase().includes(q)
    );
  });

  return (
    <AppShell
      title="Messages"
      breadcrumbs={[{ label: 'Parent / Guardian', to: '/parent' }, { label: 'Messages' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Heading level={2} size="h2">
              Parent–Teacher Messages
            </Heading>
            <Text variant="small" className="mt-1">
              Communicate securely with teachers assigned to your verified children.
            </Text>
          </div>
          {children.length > 0 && (
            <Select
              aria-label="Select child"
              value={activeStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setTeacherUserId('');
              }}
              options={children.map((c) => ({
                value: c.id,
                label: `${c.firstName} ${c.lastName} (${c.className})`,
              }))}
            />
          )}
        </div>

        {childrenQuery.isLoading && <Skeleton className="h-48 w-full" />}

        {childrenQuery.isError && (
          <ErrorState
            title="Unable to verify linked children"
            description="Please try again later."
            onRetry={() => void childrenQuery.refetch()}
          />
        )}

        {!childrenQuery.isLoading && !childrenQuery.isError && children.length === 0 && (
          <EmptyState
            title="No verified linked students"
            description="Contact your school administrator to verify your guardian relationship."
          />
        )}

        {!childrenQuery.isLoading && !childrenQuery.isError && children.length > 0 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Compose Message Card */}
            <Card className="lg:col-span-1">
              <Heading level={3} size="h3">
                New Message
              </Heading>
              <Text variant="small" className="mt-1">
                Send a direct message to one of your child&apos;s teachers.
              </Text>

              {messagesQuery.isLoading ? (
                <Skeleton className="mt-4 h-48 w-full" />
              ) : teachers.length === 0 ? (
                <p className="mt-4 text-sm text-[var(--color-text-muted)]">
                  No teachers are currently assigned to this student&apos;s courses.
                </p>
              ) : (
                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                      Teacher
                    </label>
                    <Select
                      aria-label="Select teacher"
                      value={activeTeacherUserId}
                      onChange={(e) => setTeacherUserId(e.target.value)}
                      options={teachers.map((t) => ({
                        value: t.teacherUserId,
                        label: `${t.teacherName} (${t.subjectName})`,
                      }))}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                      Subject
                    </label>
                    <Input
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Question about homework"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--color-text-secondary)]">
                      Message
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Write your message to the teacher..."
                      className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-brand-accent)] focus:outline-none"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    loading={sendMutation.isPending}
                    leftIcon={<Send className="h-4 w-4" />}
                  >
                    Send Message
                  </Button>
                </form>
              )}
            </Card>

            {/* Message History Card */}
            <Card className="lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-default)] pb-4">
                <div className="flex items-center gap-2">
                  <MessageSquare
                    className="h-5 w-5 text-[var(--color-brand-primary)]"
                    aria-hidden="true"
                  />
                  <Heading level={3} size="h3">
                    Conversations
                  </Heading>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
                    aria-hidden="true"
                  />
                  <Input
                    aria-label="Search conversations"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search messages..."
                    className="pl-9"
                  />
                </div>
              </div>

              {messagesQuery.isLoading ? (
                <Skeleton className="mt-4 h-48 w-full" />
              ) : messagesQuery.isError ? (
                <ErrorState
                  title="Unable to load messages"
                  description="Please try again."
                  onRetry={() => void messagesQuery.refetch()}
                />
              ) : filteredMessages.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--color-text-muted)]">
                  No messages yet. Send a message to start a conversation with a teacher.
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--color-border-subtle)]">
                  {filteredMessages.map((msg) => (
                    <li key={msg.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                            {msg.subject}
                          </span>
                          <Badge variant={msg.senderRole === 'TEACHER' ? 'info' : 'neutral'}>
                            To: {msg.recipientName}
                          </Badge>
                        </div>
                        <span className="text-xs text-[var(--color-text-muted)]">
                          {new Date(msg.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
                        {msg.body}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default ParentMessagesPage;
