import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AiMessageDto } from '@fsd-sdg4/contracts';
import { MarkdownMessage } from './MarkdownMessage';
import { AiActionCard } from './AiMessageBlocks';
import { AiConversationView } from './AiConversationView';
import type { AiAssistantState } from './useAiAssistant';

function buildAssistant(overrides: Partial<AiAssistantState> = {}): AiAssistantState {
  return {
    status: {
      enabled: true,
      provider: 'stub',
      model: 'stub-model',
      streaming: true,
      retentionDays: 30,
    },
    suggestions: [],
    conversations: [],
    activeConversationId: null,
    messages: [],
    isStreaming: false,
    streamingText: '',
    streamingTool: null,
    error: null,
    loadingConversation: false,
    startNewChat: vi.fn(),
    openConversation: vi.fn().mockResolvedValue(undefined),
    deleteConversation: vi.fn().mockResolvedValue(undefined),
    sendMessage: vi.fn().mockResolvedValue(undefined),
    regenerate: vi.fn().mockResolvedValue(undefined),
    submitFeedback: vi.fn().mockResolvedValue(undefined),
    confirmAction: vi.fn().mockResolvedValue(undefined),
    rejectAction: vi.fn().mockResolvedValue(undefined),
    clearError: vi.fn(),
    ...overrides,
  };
}

const assistantMessage: AiMessageDto = {
  id: 'm1',
  role: 'ASSISTANT',
  content: '## Database facts\n\nAttendance was **92%**.',
  createdAt: new Date().toISOString(),
  metrics: [{ label: 'Attendance rate', value: '92%' }],
  sources: [
    {
      tool: 'get_attendance_summary',
      label: 'Attendance records',
      dataAsOf: new Date().toISOString(),
    },
  ],
};

describe('MarkdownMessage', () => {
  it('renders headings, bold text, and lists as semantic elements', () => {
    render(
      <MarkdownMessage
        content={'## Summary\n\nThis is **important**.\n\n- First item\n- Second item'}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Summary' })).toBeInTheDocument();
    expect(screen.getByText('important').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('renders tables with headers and cells', () => {
    render(<MarkdownMessage content={'| Class | Rate |\n| --- | --- |\n| Grade 8 | 92% |'} />);
    expect(screen.getByRole('columnheader', { name: 'Class' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '92%' })).toBeInTheDocument();
  });

  it('renders raw HTML as inert text rather than executing it', () => {
    render(<MarkdownMessage content={'<script>alert(1)</script>'} />);
    expect(screen.getByText('<script>alert(1)</script>')).toBeInTheDocument();
  });

  it('only renders links for safe protocols', () => {
    render(
      <MarkdownMessage content={'[safe](https://example.com) and [bad](javascript:alert(1))'} />,
    );
    const link = screen.getByRole('link', { name: 'safe' });
    expect(link).toHaveAttribute('href', 'https://example.com');
    expect(screen.queryByRole('link', { name: 'bad' })).not.toBeInTheDocument();
  });
});

describe('AiActionCard', () => {
  it('shows the preview and requires explicit confirmation', async () => {
    const onConfirm = vi.fn();
    const onReject = vi.fn();
    render(
      <AiActionCard
        action={{
          id: 'action-1',
          toolName: 'create_assignment_draft',
          title: 'Create draft assignment',
          summary: 'A draft will be created.',
          changes: [{ label: 'Class', value: 'Grade 8 - A' }],
          status: 'PENDING',
          expiresAt: new Date().toISOString(),
        }}
        onConfirm={onConfirm}
        onReject={onReject}
      />,
    );
    expect(screen.getByText('Create draft assignment')).toBeInTheDocument();
    expect(screen.getByText('Grade 8 - A')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm and create/i }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith('action-1'));

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onReject).toHaveBeenCalledWith('action-1');
  });
});

describe('AiConversationView', () => {
  it('shows role suggestions and sends the selected prompt', () => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    render(
      <AiConversationView
        assistant={buildAssistant({
          sendMessage,
          suggestions: [{ id: 's1', label: 'My deadlines', prompt: 'Summarise my deadlines' }],
        })}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'My deadlines' }));
    expect(sendMessage).toHaveBeenCalledWith('Summarise my deadlines');
  });

  it('renders an assistant message with database facts and sources', () => {
    render(<AiConversationView assistant={buildAssistant({ messages: [assistantMessage] })} />);
    expect(screen.getAllByText(/Database facts/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Attendance rate')).toBeInTheDocument();
    expect(screen.getAllByText('92%').length).toBeGreaterThan(0);
    expect(screen.getByText('Attendance records')).toBeInTheDocument();
  });

  it('shows a typing indicator while streaming without text', () => {
    render(
      <AiConversationView
        assistant={buildAssistant({ isStreaming: true, streamingText: '', streamingTool: null })}
      />,
    );
    expect(screen.getByText(/Thinking/i)).toBeInTheDocument();
  });

  it('renders the streaming tool name while a tool runs', () => {
    render(
      <AiConversationView
        assistant={buildAssistant({
          isStreaming: true,
          streamingText: '',
          streamingTool: 'get_attendance_summary',
        })}
      />,
    );
    expect(screen.getByText(/get attendance summary/i)).toBeInTheDocument();
  });

  it('displays an error with a dismiss control', () => {
    const clearError = vi.fn();
    render(
      <AiConversationView
        assistant={buildAssistant({ error: 'Provider unavailable', clearError })}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Provider unavailable');
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(clearError).toHaveBeenCalled();
  });

  it('shows a not-available notice instead of the composer when disabled', () => {
    render(
      <AiConversationView
        assistant={buildAssistant({
          status: {
            enabled: false,
            provider: 'openai-compatible',
            model: null,
            streaming: true,
            retentionDays: 30,
          },
        })}
      />,
    );
    expect(screen.getByText(/not available/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/message edvarq ai/i)).not.toBeInTheDocument();
  });

  it('sends typed content through the composer', () => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    render(<AiConversationView assistant={buildAssistant({ sendMessage })} />);
    const input = screen.getByLabelText(/message edvarq ai/i);
    fireEvent.change(input, { target: { value: 'How is attendance?' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));
    expect(sendMessage).toHaveBeenCalledWith('How is attendance?');
  });

  it('marks feedback up/down on the assistant message', () => {
    const submitFeedback = vi.fn().mockResolvedValue(undefined);
    render(
      <AiConversationView
        assistant={buildAssistant({ messages: [assistantMessage], submitFeedback })}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /^this response was helpful$/i }));
    expect(submitFeedback).toHaveBeenCalledWith('m1', 'UP');
  });
});
