import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Bot,
  ImagePlus,
  MessageCircle,
  Minimize2,
  RotateCcw,
  Send,
  X,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  ChatbotAttachmentPayload,
  ChatbotVisitorStatus,
  fetchChatbotVisitorStatus,
  getOrCreateVisitorSessionId,
  resetVisitorSessionId,
  sendChatbotMessage
} from '../services/chatbotService';
import { SafeChatMarkdown } from './SafeChatMarkdown';

interface ChatMessageItem {
  id: string;
  sender: 'assistant' | 'user' | 'error';
  text: string;
  timestamp: string;
  imagePreviewUrl?: string;
  imageName?: string;
}

interface ChatbotWidgetProps {
  isAdminView: boolean;
  onNavigateRoute?: (url: string) => void;
}

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const DEFAULT_WELCOME_EN =
  'Hello! Welcome to Quickly Shop. How can I help you find the right product today?';
const DEFAULT_WELCOME_AR =
  'مرحباً بك في Quickly Shop! كيف يمكنني مساعدتك في العثور على المنتج المناسب اليوم؟';

export const ChatbotWidget: React.FC<ChatbotWidgetProps> = ({
  isAdminView,
  onNavigateRoute
}) => {
  const { lang, isRtl } = useLanguage();

  const [status, setStatus] = useState<ChatbotVisitorStatus | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => getOrCreateVisitorSessionId());
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<{
    payload: ChatbotAttachmentPayload;
    previewUrl: string;
  } | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const sendingLockRef = useRef(false);

  const loadStatus = useCallback(async () => {
    const res = await fetchChatbotVisitorStatus();
    if (res) {
      setStatus(res);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    const handleUpdated = () => {
      void loadStatus();
    };
    window.addEventListener('quicklyksa:chatbot-settings-updated', handleUpdated);
    return () => {
      window.removeEventListener('quicklyksa:chatbot-settings-updated', handleUpdated);
    };
  }, [loadStatus]);

  const resolvedWelcome =
    lang === 'ar' && (!status?.welcomeMessage || status.welcomeMessage === DEFAULT_WELCOME_EN)
      ? DEFAULT_WELCOME_AR
      : status?.welcomeMessage || DEFAULT_WELCOME_EN;

  // Initialize welcome message when opened for the first time
  useEffect(() => {
    if (messages.length === 0 && status?.enabled) {
      setMessages([
        {
          id: 'welcome-msg',
          sender: 'assistant',
          text: resolvedWelcome,
          timestamp: new Date().toISOString()
        }
      ]);
    }
  }, [status?.enabled, resolvedWelcome, messages.length]);

  // Keep welcome message synced in active language if conversation only has welcome message
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === 'welcome-msg') {
      setMessages([
        {
          ...messages[0],
          text: resolvedWelcome
        }
      ]);
    }
  }, [resolvedWelcome]);

  // Auto-scroll to latest message or typing indicator
  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isSending, isOpen, isMinimized]);

  // Cleanup preview object URL
  useEffect(() => {
    return () => {
      if (pendingAttachment?.previewUrl) {
        URL.revokeObjectURL(pendingAttachment.previewUrl);
      }
    };
  }, [pendingAttachment]);

  const handleClearConversation = () => {
    const nextSession = resetVisitorSessionId();
    setSessionId(nextSession);
    if (pendingAttachment?.previewUrl) {
      URL.revokeObjectURL(pendingAttachment.previewUrl);
    }
    setPendingAttachment(null);
    setAttachmentError(null);
    setMessages([
      {
        id: 'welcome-msg',
        sender: 'assistant',
        text: resolvedWelcome,
        timestamp: new Date().toISOString()
      }
    ]);
  };

  const handleSelectImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttachmentError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      setAttachmentError(
        lang === 'ar'
          ? 'صيغة الصورة غير مدعومة. المسموح: JPG، PNG، WEBP، GIF.'
          : 'Unsupported image format. Please use JPG, PNG, WEBP, or GIF.'
      );
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setAttachmentError(
        lang === 'ar'
          ? 'حجم الصورة يتجاوز الحد الأقصى المسموح به (3 ميجابايت).'
          : 'Image is too large. Maximum allowed size is 3 MB.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = typeof reader.result === 'string' ? reader.result : '';
      const base64Part = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
      if (!base64Part) {
        setAttachmentError(
          lang === 'ar' ? 'تعذرت قراءة الصورة المحددة.' : 'Failed to read selected image.'
        );
        return;
      }
      if (pendingAttachment?.previewUrl) {
        URL.revokeObjectURL(pendingAttachment.previewUrl);
      }
      setPendingAttachment({
        payload: {
          filename: file.name,
          mimeType: file.type.toLowerCase(),
          sizeBytes: file.size,
          dataBase64: base64Part
        },
        previewUrl: URL.createObjectURL(file)
      });
    };
    reader.onerror = () => {
      setAttachmentError(
        lang === 'ar' ? 'تعذرت قراءة الصورة المحددة.' : 'Failed to read selected image.'
      );
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAttachment = () => {
    if (pendingAttachment?.previewUrl) {
      URL.revokeObjectURL(pendingAttachment.previewUrl);
    }
    setPendingAttachment(null);
    setAttachmentError(null);
  };

  const handleSend = async () => {
    if (sendingLockRef.current || isSending) return;

    const trimmed = inputText.trim();
    const attachmentSnapshot = pendingAttachment;

    if (!trimmed && !attachmentSnapshot) return;

    sendingLockRef.current = true;
    setIsSending(true);
    setAttachmentError(null);

    const clientMessageId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const userMsg: ChatMessageItem = {
      id: clientMessageId,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
      imagePreviewUrl: attachmentSnapshot?.previewUrl,
      imageName: attachmentSnapshot?.payload.filename
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setPendingAttachment(null);

    try {
      const result = await sendChatbotMessage({
        message: trimmed,
        sessionId,
        clientMessageId,
        attachment: attachmentSnapshot?.payload
      });

      if (result.ok && result.reply) {
        setMessages(prev => [
          ...prev,
          {
            id: `reply-${Date.now()}`,
            sender: 'assistant',
            text: result.reply!,
            timestamp: new Date().toISOString()
          }
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'error',
            text:
              result.error ||
              (lang === 'ar'
                ? 'تعذر الوصول إلى المساعد حالياً. يرجى المحاولة لاحقاً.'
                : 'Unable to reach the assistant right now. Please try again shortly.'),
            timestamp: new Date().toISOString()
          }
        ]);
      }
    } finally {
      sendingLockRef.current = false;
      setIsSending(false);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  // Show only on customer-facing pages and only when enabled in Admin Panel
  if (isAdminView || !status?.enabled) {
    return null;
  }

  const assistantTitle = status.chatbotName || 'Quickly Shop AI Assistant';
  const openAria = lang === 'ar' ? 'فتح مساعد التسوق الذكي' : 'Open Quickly Shop AI Assistant';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed bottom-20 right-4 sm:bottom-20 sm:right-5 z-50 flex flex-col items-end gap-3 print:hidden"
    >
      {/* Chat Window */}
      {isOpen && !isMinimized && (
        <section
          aria-label={assistantTitle}
          className="w-[calc(100vw-2rem)] sm:w-[390px] h-[520px] max-h-[calc(100vh-5.5rem)] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden transition-all"
        >
          {/* Header */}
          <div className="bg-slate-950 dark:bg-slate-950 text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs font-bold truncate">{assistantTitle}</h2>
                <p className="text-[10px] text-slate-400 flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      status.configured ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span>
                    {lang === 'ar'
                      ? status.configured
                        ? 'متصل وجاهز للمساعدة'
                        : 'بانتظار الإعداد'
                      : status.configured
                      ? 'Online · Shopping Assistant'
                      : 'Not configured'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClearConversation}
                title={lang === 'ar' ? 'مسح المحادثة' : 'Clear conversation'}
                aria-label={lang === 'ar' ? 'مسح المحادثة' : 'Clear conversation'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                title={lang === 'ar' ? 'تصغير' : 'Minimize'}
                aria-label={lang === 'ar' ? 'تصغير' : 'Minimize'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsMinimized(false);
                }}
                title={lang === 'ar' ? 'إغلاق' : 'Close'}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
            {messages.map(msg => {
              const isUser = msg.sender === 'user';
              const isError = msg.sender === 'error';

              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    dir="auto"
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-ee-xs'
                        : isError
                        ? 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-200 rounded-es-xs'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-es-xs'
                    }`}
                  >
                    {msg.imagePreviewUrl && (
                      <div className="mb-2">
                        <img
                          src={msg.imagePreviewUrl}
                          alt={msg.imageName || 'Uploaded attachment'}
                          className="max-h-40 rounded-lg object-cover border border-white/20"
                        />
                      </div>
                    )}

                    {isError ? (
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{msg.text}</span>
                      </div>
                    ) : msg.text ? (
                      <SafeChatMarkdown
                        text={msg.text}
                        isUserBubble={isUser}
                        onNavigateRoute={onNavigateRoute}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-es-xs px-3.5 py-2.5 flex items-center gap-1.5 shadow-xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Pending Image Attachment Preview */}
          {(pendingAttachment || attachmentError) && (
            <div className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 shrink-0">
              {attachmentError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                  {attachmentError}
                </p>
              )}
              {pendingAttachment && (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={pendingAttachment.previewUrl}
                      alt={pendingAttachment.payload.filename}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-300 dark:border-slate-700"
                    />
                    <div className="min-w-0 text-[11px]">
                      <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {pendingAttachment.payload.filename}
                      </p>
                      <p className="text-slate-500">
                        {Math.round(pendingAttachment.payload.sizeBytes / 1024)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveAttachment}
                    aria-label={lang === 'ar' ? 'إزالة الصورة' : 'Remove attachment'}
                    className="p-1 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Input Composer */}
          <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-end gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleSelectImage}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSending}
              title={lang === 'ar' ? 'إرفاق صورة' : 'Attach image (max 3 MB)'}
              aria-label={lang === 'ar' ? 'إرفاق صورة' : 'Attach image'}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <textarea
              ref={inputRef}
              dir="auto"
              rows={1}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSending}
              placeholder={
                lang === 'ar'
                  ? 'اسأل عن المنتجات أو العروض...'
                  : 'Ask about products, specs, or deals...'
              }
              className="flex-1 resize-none max-h-24 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />

            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={isSending || (!inputText.trim() && !pendingAttachment)}
              title={lang === 'ar' ? 'إرسال' : 'Send message'}
              aria-label={lang === 'ar' ? 'إرسال' : 'Send message'}
              className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>
        </section>
      )}

      {/* Minimized Pill */}
      {isOpen && isMinimized && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-950 text-white border border-slate-800 shadow-xl">
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="flex items-center gap-2 text-xs font-bold cursor-pointer"
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            <span>{assistantTitle}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setIsMinimized(false);
            }}
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Bottom-Right Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setIsMinimized(false);
          }}
          aria-label={openAria}
          className="group flex items-center gap-2.5 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25 border border-emerald-500/40 transition-all cursor-pointer"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-xs font-bold hidden sm:inline">
            {lang === 'ar' ? 'مساعد التسوق' : 'AI Assistant'}
          </span>
        </button>
      )}
    </div>
  );
};
