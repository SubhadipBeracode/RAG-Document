import React, {
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";

import {
  ArrowLeft,
  Send,
  FileText,
  Sparkles,
  Plus,
  AlertCircle,
} from "lucide-react-native";

import {
  router,
  useLocalSearchParams,
} from "expo-router";

import { useTheme } from "../../context/ThemeContext";
import AppButton from "../../components/ui/AppButton";

import {
  chatWithDocument,
  getConversationById,
} from "../../services/api";

export default function ChatScreen() {
  const { colors } = useTheme();

  const styles = createStyles(colors);

  const {
    documentId,
    documentName,
    conversationId: initialConversationId,
    from,
  } = useLocalSearchParams();

  const [conversationId, setConversationId] =
    useState(
      initialConversationId || null
    );

  const [messages, setMessages] =
    useState([]);

  const [question, setQuestion] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [loadingConversation, setLoadingConversation] =
    useState(false);

  /*
   * Load an existing conversation
   */
  useEffect(() => {
    const loadConversation = async () => {
      if (!initialConversationId) {
        setMessages([]);
        setConversationId(null);
        return;
      }

      try {
        setLoadingConversation(true);

        const data =
          await getConversationById(
            initialConversationId
          );

        setMessages(
          data.conversation?.messages || []
        );

        setConversationId(
          initialConversationId
        );
      } catch (error) {
        console.error(
          "Loading conversation failed:",
          error
        );
      } finally {
        setLoadingConversation(false);
      }
    };

    loadConversation();
  }, [initialConversationId]);

  /*
   * Send question
   */
  const handleSend = async () => {
    const trimmedQuestion =
      question.trim();

    if (!trimmedQuestion || loading) {
      return;
    }

    const userMessage = {
      role: "user",
      content: trimmedQuestion,
    };

    const assistantMessage = {
      role: "assistant",
      content: "",
      sources: [],
    };

    setMessages((current) => [
      ...current,
      userMessage,
      assistantMessage,
    ]);

    setQuestion("");
    setLoading(true);

    try {
      await chatWithDocument({
        question: trimmedQuestion,
        conversationId,
        documentId:
          documentId || undefined,

        /*
         * Receive AI tokens immediately
         */
        onToken: (token) => {
          setMessages((current) => {
            const updated = [...current];

            const lastIndex =
              updated.length - 1;

            if (
              updated[lastIndex]?.role ===
              "assistant"
            ) {
              updated[lastIndex] = {
                ...updated[lastIndex],
                content:
                  updated[lastIndex].content +
                  token,
              };
            }

            return updated;
          });
        },

        /*
         * Stream completed
         */
        onComplete: (data) => {
          if (data.conversationId) {
            setConversationId(
              data.conversationId
            );
          }

          setMessages((current) => {
            const updated = [...current];

            const lastIndex =
              updated.length - 1;

            if (
              updated[lastIndex]?.role ===
              "assistant"
            ) {
              updated[lastIndex] = {
                ...updated[lastIndex],
                content:
                  data.answer ||
                  updated[lastIndex].content,
                sources:
                  data.sources || [],
              };
            }

            return updated;
          });
        },
      });
    } catch (error) {
      console.error(
        "Chat request failed:",
        error
      );

      /*
       * Remove empty assistant message
       */
      setMessages((current) =>
        current.filter(
          (_, index) =>
            index !== current.length - 1
        )
      );

      const errorMessage = {
        role: "assistant",
        content:
          error.message ||
          "Something went wrong. Please try again.",
        isError: true,
      };

      setMessages((current) => [
        ...current,
        errorMessage,
      ]);
    } finally {
      setLoading(false);
    }
  };

  /*
   * Suggested question
   */
  const handleSuggestion = (suggestion) => {
    if (loading) {
      return;
    }

    setQuestion(suggestion);
  };

  /*
   * Render long AI answers
   */
  const renderMessageContent = (
    content,
    isUser,
    isError
  ) => {
    if (isUser || isError) {
      return (
        <Text
          style={[
            styles.messageText,
            isUser
              ? styles.userMessageText
              : styles.errorMessageText,
          ]}
        >
          {content}
        </Text>
      );
    }

    const parts = content
      .split(/\n+/)
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length <= 1) {
      return (
        <Text
          style={[
            styles.messageText,
            styles.assistantMessageText,
          ]}
        >
          {content}
        </Text>
      );
    }

    return (
      <View>
        {parts.map((part, index) => {
          const isBullet =
            part.startsWith("- ") ||
            part.startsWith("• ") ||
            /^\d+\.\s/.test(part);

          const cleanedPart =
            part.startsWith("- ")
              ? part.slice(2)
              : part.startsWith("• ")
                ? part.slice(2)
                : part;

          return (
            <Text
              key={index}
              style={[
                styles.messageText,
                styles.assistantMessageText,
                index > 0 &&
                styles.answerParagraph,
                isBullet &&
                styles.answerBullet,
              ]}
            >
              {isBullet ? "• " : ""}
              {cleanedPart}
            </Text>
          );
        })}
      </View>
    );
  };

  /*
   * Render individual message
   */
  const renderMessage = ({
    item,
  }) => {
    const isUser =
      item.role === "user";

    return (
      <View
        style={[
          styles.messageRow,
          isUser
            ? styles.userRow
            : styles.assistantRow,
        ]}
      >
        {!isUser && (
          <View
            style={[
              styles.aiIcon,
              item.isError &&
              styles.errorIcon,
            ]}
          >
            {item.isError ? (
              <AlertCircle
                size={15}
                color={colors.danger}
                strokeWidth={2}
              />
            ) : (
              <Sparkles
                size={15}
                color={colors.primary}
                strokeWidth={2}
              />
            )}
          </View>
        )}

        <View
          style={[
            styles.messageBubble,
            isUser
              ? styles.userBubble
              : styles.assistantBubble,
            item.isError &&
            styles.errorBubble,
          ]}
        >
          {renderMessageContent(
            item.content,
            isUser,
            item.isError
          )}

          {!isUser &&
            !item.isError &&
            item.sources?.length > 0 && (
              <View
                style={styles.sourcesContainer}
              >
                <Text
                  style={styles.sourcesTitle}
                >
                  Sources
                </Text>

                {item.sources.map(
                  (source, index) => (
                    <View
                      key={
                        source.chunkId ||
                        index
                      }
                      style={styles.sourceRow}
                    >
                      <FileText
                        size={13}
                        color={
                          colors.secondaryText
                        }
                        strokeWidth={1.8}
                      />

                      <Text
                        style={
                          styles.sourceText
                        }
                      >
                        {source.documentName ||
                          "Document"}

                        {source.pageNumber
                          ? ` • Page ${source.pageNumber}`
                          : ""}
                      </Text>
                    </View>
                  )
                )}
              </View>
            )}
        </View>
      </View>
    );
  };

  /*
   * Empty state
   */
  const renderEmptyState = () => {
    const hasDocument = !!documentId;

    if (!hasDocument) {
      return (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <FileText
              size={25}
              color={colors.primary}
              strokeWidth={1.8}
            />
          </View>

          <Text style={styles.emptyTitle}>
            Add a PDF to chat
          </Text>

          <Text style={styles.emptyText}>
            Upload a PDF document first to start
            asking questions about it.
          </Text>

          <View style={styles.addPdfWrap}>
            <AppButton
              label="Add PDF"
              variant="filled"
              onPress={() => router.replace("/documents")}
              style={{
                paddingVertical: 12,
                paddingHorizontal: 22,
                borderRadius: 23,
              }}
            />
          </View>
        </View>
      );
    }

    const suggestions = [
      "What is this document about?",
      "Summarize this document",
      "What are the key points?",
      "Explain the main topic simply",
    ];

    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIcon}>
          <Sparkles
            size={25}
            color={colors.primary}
            strokeWidth={1.8}
          />
        </View>

        <Text style={styles.emptyTitle}>
          Ask about this document
        </Text>

        <Text style={styles.emptyText}>
          Ask a question and I'll find the
          relevant information from your PDF.
        </Text>

        <View style={styles.suggestionsContainer}>
          {suggestions.map(
            (suggestion, index) => (
              <AppButton
                key={index}
                fullWidth
                label={suggestion}
                variant="outlined"
                onPress={() =>
                  handleSuggestion(suggestion)
                }
                disabled={loading}
                style={{
                  paddingVertical: 11,
                  paddingHorizontal: 13,
                  borderRadius: 12,
                  borderColor: colors.border,
                }}
              />
            )
          )}
        </View>
      </View>
    );
  };

  /*
   * Bottom input is only useful when a document is selected.
   * With no documentId there is nothing to ask about (the empty
   * state says "Add a PDF to chat"), so hide it. A selected
   * document with no messages yet still shows it — that is how
   * the first question of a new conversation is typed.
   * Also hide it while an existing conversation is loading.
   */
  const showInput = !!documentId && !loadingConversation;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : "height"
      }
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => {
            if (from === "chats") {
              router.replace("/chats");
            } else {
              router.replace("/documents");
            }
          }}
          hitSlop={8}
        >
          <ArrowLeft
            size={21}
            color={colors.text}
            strokeWidth={2}
          />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text
            style={styles.headerTitle}
            numberOfLines={1}
          >
            {documentName || "Document Chat"}
          </Text>

          <Text style={styles.headerSubtitle}>
            Ask questions about your document
          </Text>
        </View>

        {/* New Chat */}
        <Pressable
          style={styles.newChatButton}
          onPress={() => {
            setMessages([]);
            setQuestion("");
            setConversationId(null);

            router.replace({
              pathname: "/chat",
              params: {
                documentId:
                  documentId || "",
                documentName:
                  documentName ||
                  "Document Chat",
                from:
                  from || "documents",
              },
            });
          }}
          hitSlop={8}
        >
          <Plus
            size={20}
            color={colors.text}
            strokeWidth={2}
          />
        </Pressable>
      </View>

      {/* Messages */}
      {loadingConversation ? (
        <View style={styles.loadingState}>
          <ActivityIndicator
            size="small"
            color={colors.primary}
          />

          <Text style={styles.loadingText}>
            Loading conversation...
          </Text>
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={(_, index) =>
            `${index}`
          }
          renderItem={renderMessage}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            messages.length === 0
              ? styles.emptyList
              : styles.messagesList
          }
          ListEmptyComponent={
            renderEmptyState
          }
          keyboardShouldPersistTaps="handled"
        />
      )}

      {/* AI thinking */}
      {loading && messages[messages.length - 1]?.role ===
        "assistant" &&
        !messages[messages.length - 1]?.content && (
          <View style={styles.typingContainer}>
            <View style={styles.typingIcon}>
              <Sparkles
                size={14}
                color={colors.primary}
                strokeWidth={2}
              />
            </View>

            <Text style={styles.typingText}>
              Thinking
            </Text>

            <View style={styles.dotsContainer}>
              <View style={styles.dot} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </View>
          </View>
        )}

      {/* Input */}
      {showInput && (
      <View style={styles.inputWrapper}>
        <View style={styles.inputContainer}>
          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder="Ask something about this PDF..."
            placeholderTextColor={
              colors.mutedText
            }
            style={styles.input}
            multiline
            maxLength={2000}
            editable={!loading}
            onSubmitEditing={handleSend}
          />

          <Pressable
            style={[
              styles.sendButton,
              (!question.trim() ||
                loading) &&
              styles.sendButtonDisabled,
            ]}
            onPress={handleSend}
            disabled={
              !question.trim() ||
              loading
            }
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            ) : (
              <Send
                size={18}
                color="#000000"
                strokeWidth={2}
              />
            )}
          </Pressable>
        </View>
      </View>
      )}
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        colors.background,
    },

    /*
     * Header
     */
    header: {
      flexDirection: "row",
      alignItems: "center",

      paddingHorizontal: 18,
      paddingTop: 44,
      paddingBottom: 14,

      borderBottomWidth: 1,
      borderBottomColor:
        colors.border,

      backgroundColor:
        colors.background,
    },

    backButton: {
      width: 42,
      height: 42,

      borderRadius: 13,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.surface,

      borderWidth: 1,
      borderColor:
        colors.border,

      marginRight: 12,
    },

    headerInfo: {
      flex: 1,
      minWidth: 0,
    },

    headerTitle: {
      fontSize: 16,
      fontWeight: "650",
      color: colors.text,
    },

    headerSubtitle: {
      marginTop: 3,
      fontSize: 12,
      color: colors.secondaryText,
    },

    /*
     * Messages
     */
    messagesList: {
      paddingHorizontal: 16,
      paddingTop: 18,
      paddingBottom: 12,
    },

    messageRow: {
      flexDirection: "row",
      marginBottom: 14,
    },

    userRow: {
      justifyContent: "flex-end",
    },

    assistantRow: {
      justifyContent: "flex-start",
      alignItems: "flex-start",
    },

    aiIcon: {
      width: 28,
      height: 28,

      borderRadius: 9,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.primaryLight,

      marginRight: 8,
      marginTop: 2,
    },

    errorIcon: {
      backgroundColor:
        colors.background,
    },

    messageBubble: {
      maxWidth: "82%",

      paddingHorizontal: 14,
      paddingVertical: 11,

      borderRadius: 16,
    },

    userBubble: {
      backgroundColor:
        colors.userMessage,

      borderBottomRightRadius: 5,
    },

    assistantBubble: {
      backgroundColor:
        colors.assistantMessage,

      borderBottomLeftRadius: 5,

      borderWidth: 1,
      borderColor:
        colors.border,
    },

    errorBubble: {
      borderColor:
        colors.danger,
      backgroundColor:
        colors.assistantMessage,
    },

    messageText: {
      fontSize: 14,
      lineHeight: 21,
    },

    userMessageText: {
      color: "#FFFFFF",
    },

    assistantMessageText: {
      color: colors.text,
    },

    errorMessageText: {
      color: colors.danger,
    },

    /*
     * Long answer spacing
     */
    answerParagraph: {
      marginTop: 10,
    },

    answerBullet: {
      lineHeight: 22,
    },

    /*
     * Sources
     */
    sourcesContainer: {
      marginTop: 12,
      paddingTop: 10,

      borderTopWidth: 1,
      borderTopColor:
        colors.border,
    },

    sourcesTitle: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondaryText,
      marginBottom: 7,
    },

    sourceRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 5,
    },

    sourceText: {
      flex: 1,
      marginLeft: 5,
      fontSize: 11,
      color: colors.secondaryText,
    },

    /*
     * Empty state
     */
    emptyList: {
      flexGrow: 1,
    },

    emptyState: {
      flex: 1,

      alignItems: "center",
      justifyContent: "center",

      paddingHorizontal: 30,
      paddingBottom: 40,
    },

    emptyIcon: {
      width: 58,
      height: 58,

      borderRadius: 18,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.primaryLight,

      marginBottom: 16,
    },

    emptyTitle: {
      fontSize: 18,
      fontWeight: "650",
      color: colors.text,
      marginBottom: 7,
      textAlign: "center",
    },

    emptyText: {
      fontSize: 13,
      lineHeight: 20,
      color: colors.secondaryText,
      textAlign: "center",
      marginBottom: 20,
    },

    /*
     * Suggestions
     */
    suggestionsContainer: {
      width: "100%",
      gap: 8,
    },

    /*
     * Loading
     */
    loadingState: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },

    loadingText: {
      marginTop: 10,
      fontSize: 13,
      color: colors.secondaryText,
    },

    /*
     * AI Thinking
     */
    typingContainer: {
      flexDirection: "row",
      alignItems: "center",

      paddingHorizontal: 18,
      paddingBottom: 7,
    },

    typingIcon: {
      width: 24,
      height: 24,

      borderRadius: 8,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.primaryLight,

      marginRight: 7,
    },

    typingText: {
      fontSize: 12,
      color: colors.secondaryText,
    },

    dotsContainer: {
      flexDirection: "row",
      alignItems: "center",
      marginLeft: 4,
      gap: 3,
    },

    dot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor:
        colors.secondaryText,
      opacity: 0.7,
    },

    /*
     * Input
     */
    inputWrapper: {
      paddingHorizontal: 14,
      paddingTop: 8,
      paddingBottom: 12,

      borderTopColor:
        colors.border,

      backgroundColor:
        colors.background,
    },

    inputContainer: {
      minHeight: 52,
      maxHeight: 130,

      flexDirection: "row",
      alignItems: "flex-end",

      borderRadius: 37,

      backgroundColor:
        colors.surface,

      borderWidth: 1,
      borderColor:
        colors.border,

      paddingLeft: 14,
      paddingRight: 7,
      paddingVertical: 6,
    },

    input: {
      flex: 1,

      minHeight: 38,
      maxHeight: 110,

      paddingTop: 9,
      paddingBottom: 8,

      paddingRight: 8,

      fontSize: 14,
      lineHeight: 20,

      color: colors.text,
    },

    sendButton: {
      width: 40,
      height: 40,

      borderRadius: 23,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.primary,
    },

    sendButtonDisabled: {
      opacity: 0.45,
    },

    newChatButton: {
      width: 40,
      height: 40,

      borderRadius: 20,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.card,

      borderWidth: 1,
      borderColor:
        colors.border,
    },
    addPdfWrap: {
      alignItems: "center",
    },
  });