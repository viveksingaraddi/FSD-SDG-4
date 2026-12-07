import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AiConversationSummaryDto,
  AiMessageDto,
  AiStatusDto,
  AiStreamEvent,
  AiSuggestedPromptDto,
} from '@fsd-sdg4/contracts';
import {
  confirmAiAction,
  createAiConversation,
  deleteAiConversation,
  fetchAiConversation,
  fetchAiConversations,
  fetchAiStatus,
  fetchAiSuggestions,
  regenerateAiResponse,
  rejectAiAction,
  streamAiMessage,
  submitAiFeedback,
} from './aiApi';

export interface AiAssistantState {
  status: AiStatusDto | null;
  suggestions: AiSuggestedPromptDto[];
  conversations: AiConversationSummaryDto[];
  activeConversationId: string | null;
  messages: AiMessageDto[];
  isStreaming: boolean;
  streamingText: string;
  streamingTool: string | null;
  error: string | null;
  loadingConversation: boolean;
  startNewChat: () => void;
  openConversation: (conversationId: string) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  regenerate: () => Promise<void>;
  submitFeedback: (messageId: string, rating: 'UP' | 'DOWN') => Promise<void>;
  confirmAction: (actionId: string) => Promise<void>;
  rejectAction: (actionId: string) => Promise<void>;
  clearError: () => void;
}

function tempMessage(role: 'USER' | 'ASSISTANT', content: string): AiMessageDto {
  return {
    id: `temp-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Owns the assistant's conversational state. All data is server-authorised;
 * this hook never sends role, tenant, or user identifiers.
 */
export function useAiAssistant(enabled: boolean, pathname?: string): AiAssistantState {
  const [status, setStatus] = useState<AiStatusDto | null>(null);
  const [suggestions, setSuggestions] = useState<AiSuggestedPromptDto[]>([]);
  const [conversations, setConversations] = useState<AiConversationSummaryDto[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessageDto[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [streamingTool, setStreamingTool] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const conversationRef = useRef<string | null>(null);

  useEffect(() => {
    conversationRef.current = activeConversationId;
  }, [activeConversationId]);

  const refreshConversations = useCallback(async () => {
    try {
      const list = await fetchAiConversations();
      setConversations(list);
    } catch {
      // Conversation list failures are non-fatal for the active chat.
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      try {
        const statusResult = await fetchAiStatus();
        if (cancelled) return;
        setStatus(statusResult);
        if (!statusResult.enabled) return;
        await refreshConversations();
      } catch {
        if (!cancelled) {
          setError('The assistant is currently unavailable. Please try again later.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, refreshConversations]);

  // Suggestions are page-aware and refresh as the user navigates. Failures are
  // non-fatal so the assistant remains usable for free-form questions.
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      try {
        const suggestionsResult = await fetchAiSuggestions(pathname);
        if (!cancelled) setSuggestions(suggestionsResult);
      } catch {
        /* suggestions are optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, pathname]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const startNewChat = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setStreamingText('');
    setStreamingTool(null);
    setError(null);
    setActiveConversationId(null);
    setMessages([]);
  }, []);

  const openConversation = useCallback(async (conversationId: string) => {
    abortRef.current?.abort();
    setLoadingConversation(true);
    setError(null);
    try {
      const conversation = await fetchAiConversation(conversationId);
      setActiveConversationId(conversation.id);
      setMessages(conversation.messages);
    } catch {
      setError('That conversation could not be loaded. It may have been removed.');
    } finally {
      setLoadingConversation(false);
    }
  }, []);

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      await deleteAiConversation(conversationId);
      setConversations((current) => current.filter((item) => item.id !== conversationId));
      if (conversationRef.current === conversationId) {
        startNewChat();
      }
    },
    [startNewChat],
  );

  const runStream = useCallback(
    async (conversationId: string, content: string, mode: 'send' | 'regenerate'): Promise<void> => {
      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);
      setStreamingText('');
      setStreamingTool(null);
      setError(null);

      let assembled = '';
      try {
        const handlers = {
          signal: controller.signal,
          onEvent: (event: AiStreamEvent) => {
            switch (event.type) {
              case 'meta':
                setActiveConversationId(event.conversationId);
                break;
              case 'delta':
                assembled += event.text;
                setStreamingText(assembled);
                break;
              case 'tool':
                setStreamingTool(event.status === 'started' ? event.name : null);
                break;
              case 'done':
                setMessages((current) => [...current, event.message]);
                setStreamingText('');
                setStreamingTool(null);
                break;
              case 'error':
                setError(event.detail);
                setStreamingTool(null);
                break;
              default:
                break;
            }
          },
        };

        if (mode === 'send') {
          await streamAiMessage(conversationId, content, handlers);
        } else {
          await regenerateAiResponse(conversationId, handlers);
        }
        await refreshConversations();
      } catch (streamError) {
        if (streamError instanceof DOMException && streamError.name === 'AbortError') return;
        setError(
          streamError instanceof Error
            ? streamError.message
            : 'The assistant could not complete the response.',
        );
      } finally {
        setIsStreaming(false);
        setStreamingText('');
        setStreamingTool(null);
        abortRef.current = null;
      }
    },
    [refreshConversations],
  );

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (trimmed.length === 0 || isStreaming) return;

      setError(null);
      let conversationId = conversationRef.current;
      if (conversationId === null) {
        try {
          const conversation = await createAiConversation();
          conversationId = conversation.id;
          setActiveConversationId(conversation.id);
        } catch {
          setError('A new conversation could not be started. Please try again.');
          return;
        }
      }

      setMessages((current) => [...current, tempMessage('USER', trimmed)]);
      await runStream(conversationId, trimmed, 'send');
    },
    [isStreaming, runStream],
  );

  const regenerate = useCallback(async () => {
    if (conversationRef.current === null || isStreaming) return;
    await runStream(conversationRef.current, '', 'regenerate');
  }, [isStreaming, runStream]);

  const submitFeedback = useCallback(async (messageId: string, rating: 'UP' | 'DOWN') => {
    if (conversationRef.current === null) return;
    try {
      const updated = await submitAiFeedback(conversationRef.current, messageId, rating);
      setMessages((current) =>
        current.map((message) =>
          message.id === messageId
            ? {
                ...message,
                ...(updated.feedbackRating !== undefined
                  ? { feedbackRating: updated.feedbackRating }
                  : {}),
              }
            : message,
        ),
      );
    } catch {
      setError('Feedback could not be saved. Please try again.');
    }
  }, []);

  const confirmAction = useCallback(async (actionId: string) => {
    if (conversationRef.current === null) return;
    try {
      const outcome = await confirmAiAction(conversationRef.current, actionId);
      setMessages((current) => [
        ...current.map((message) =>
          message.action?.id === actionId
            ? { ...message, action: { ...message.action, status: 'EXECUTED' as const } }
            : message,
        ),
        outcome.message,
      ]);
    } catch (confirmError) {
      setError(
        confirmError instanceof Error ? confirmError.message : 'The action could not be completed.',
      );
    }
  }, []);

  const rejectAction = useCallback(async (actionId: string) => {
    if (conversationRef.current === null) return;
    try {
      await rejectAiAction(conversationRef.current, actionId);
      setMessages((current) =>
        current.map((message) =>
          message.action?.id === actionId
            ? { ...message, action: { ...message.action, status: 'REJECTED' as const } }
            : message,
        ),
      );
    } catch {
      setError('The action could not be dismissed. Please try again.');
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    status,
    suggestions,
    conversations,
    activeConversationId,
    messages,
    isStreaming,
    streamingText,
    streamingTool,
    error,
    loadingConversation,
    startNewChat,
    openConversation,
    deleteConversation,
    sendMessage,
    regenerate,
    submitFeedback,
    confirmAction,
    rejectAction,
    clearError,
  };
}
