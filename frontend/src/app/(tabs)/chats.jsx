import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";

import {
  MessageCircle,
  Trash2,
  RefreshCw,
  FileText,
} from "lucide-react-native";

import { router, useFocusEffect } from "expo-router";
import CustomAlert from "../../components/CustomAlert";
import { useTheme } from "../../context/ThemeContext";

import {
  getConversations,
  deleteConversation,
} from "../../services/api";

export default function ChatsScreen() {
  const { colors } = useTheme();

  const styles = createStyles(colors);

  const [conversations, setConversations] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [alert, setAlert] = useState({
    visible: false,
    title: "",
    message: "",
    type: "info",
  });

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getConversations();

      setConversations(data.conversations || []);
    } catch (error) {
      console.error(
        "Loading conversations failed:",
        error
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

  const handleRefresh = async () => {
    try {
      setRefreshing(true);

      const data =
        await getConversations();

      setConversations(
        data.conversations || []
      );
    } catch (error) {
      console.error(
        "Refresh chats failed:",
        error
      );

      setAlert({
        visible: true,
        title: "Refresh failed",
        message: error.message,
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleOpenConversation = (conversation) => {
    router.push({
      pathname: "/chat",
      params: {
        conversationId: conversation._id,

        documentId:
          conversation.documentId?._id || "",

        documentName:
          conversation.documentId?.originalName ||
          "Document Chat",

        from: "chats",
      },
    });
  };

  const handleDelete = (
    conversation
  ) => {
    setAlert({
      visible: true,
      title: "Delete conversation?",
      message:
        "This conversation will be permanently deleted.",
      type: "delete",
      conversationId:
        conversation._id,
    });
  };

  const confirmDelete = async (
    conversationId
  ) => {
    try {
      await deleteConversation(
        conversationId
      );

      setConversations(
        (current) =>
          current.filter(
            (conversation) =>
              conversation._id !==
              conversationId
          )
      );
    } catch (error) {
      console.error(
        "Conversation deletion failed:",
        error
      );

      Alert.alert(
        "Delete failed",
        error.message
      );
    }
  };

  const renderConversation = ({
    item,
  }) => {
    return (
      <Pressable
        style={styles.chatCard}
        onPress={() =>
          handleOpenConversation(item)
        }
      >
        <View style={styles.chatIcon}>
          <MessageCircle
            size={22}
            color={colors.primary}
            strokeWidth={2}
          />
        </View>

        <View style={styles.chatInfo}>
          <Text
            style={styles.chatTitle}
            numberOfLines={1}
          >
            {item.title ||
              "New Conversation"}
          </Text>

          <View style={styles.metaRow}>
            <FileText
              size={13}
              color={colors.secondaryText}
              strokeWidth={1.8}
            />

            <Text
              style={styles.metaText}
              numberOfLines={1}
            >
              {item.documentId?.originalName ||
                "General conversation"}
            </Text>
          </View>

          <Text style={styles.dateText}>
            {formatDate(item.updatedAt)}
          </Text>
        </View>

        <Pressable
          style={styles.deleteButton}
          onPress={(event) => {
            event.stopPropagation();
            handleDelete(item);
          }}
          hitSlop={8}
        >
          <Trash2
            size={18}
            color={colors.secondaryText}
            strokeWidth={2}
          />
        </Pressable>
      </Pressable>
    );
  };

  const renderEmptyState = () => {
    if (loading) {
      return (
        <View style={styles.centerState}>
          <ActivityIndicator
            size="small"
            color={colors.primary}
          />

          <Text style={styles.stateText}>
            Loading chats...
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <View style={styles.iconContainer}>
          <Image
            source={require("../../../assets/chat.png")}
            style={styles.image}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.emptyTitle}>
          No conversations yet
        </Text>

        <Text style={styles.emptyText}>
          Your document conversations will
          appear here.
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>
            Your Chats
          </Text>

          <Text style={styles.subtitle}>
            Continue a conversation with your
            documents.
          </Text>
        </View>

        {conversations.length > 0 && (
          <Pressable
            style={styles.refreshButton}
            onPress={handleRefresh}
            hitSlop={8}
          >
            <RefreshCw
              size={19}
              color={colors.secondaryText}
              strokeWidth={2}
            />
          </Pressable>
        )}
      </View>

      {!loading &&
        conversations.length > 0 ? (
        <FlatList
          data={conversations}
          keyExtractor={(item) =>
            item._id
          }
          renderItem={
            renderConversation
          }
          showsVerticalScrollIndicator={
            false
          }
          contentContainerStyle={
            styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={
                colors.primary
              }
            />
          }
          ListHeaderComponent={
            <Text
              style={styles.countText}
            >
              {conversations.length}{" "}
              {conversations.length === 1
                ? "conversation"
                : "conversations"}
            </Text>
          }
        />
      ) : (
        renderEmptyState()
      )}

      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        {...(alert.type === "delete"
          ? {
            cancelText: "Cancel",
            confirmText: "Delete",
            destructive: true,

            onCancel: () =>
              setAlert((current) => ({
                ...current,
                visible: false,
              })),

            onConfirm: () => {
              const conversationId =
                alert.conversationId;

              setAlert((current) => ({
                ...current,
                visible: false,
              }));

              confirmDelete(conversationId);
            },
          }
          : {
            buttonText: "OK",

            onButtonPress: () =>
              setAlert((current) => ({
                ...current,
                visible: false,
              })),
          })}
      />
    </View>
  );
}

const formatDate = (date) => {
  if (!date) {
    return "";
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  const now = new Date();
  const diffMs = now.getTime() - value.getTime();

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < minute) {
    return "Just now";
  }

  if (diffMs < hour) {
    const minutes = Math.floor(diffMs / minute);
    return `${minutes}m ago`;
  }

  if (diffMs < day) {
    const hours = Math.floor(diffMs / hour);
    return `${hours}h ago`;
  }

  if (diffMs < 2 * day) {
    return "Yesterday";
  }

  return value.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};
const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingHorizontal: 22,
      paddingTop: 40,
    },

    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
    },

    headerText: {
      flex: 1,
      paddingRight: 15,
    },

    title: {
      fontSize: 27,
      fontWeight: "700",
      color: colors.text,
      letterSpacing: -0.5,
    },

    subtitle: {
      marginTop: 7,
      fontSize: 14,
      lineHeight: 20,
      color: colors.secondaryText,
    },

    refreshButton: {
      width: 42,
      height: 42,

      alignItems: "center",
      justifyContent: "center",

      borderRadius: 14,

      backgroundColor: colors.surface,

      borderWidth: 1,
      borderColor: colors.border,
    },

    listContent: {
      paddingTop: 24,
      paddingBottom: 30,
    },

    countText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.secondaryText,
      marginBottom: 10,
    },

    chatCard: {
      minHeight: 78,

      flexDirection: "row",
      alignItems: "center",

      paddingHorizontal: 13,
      paddingVertical: 12,

      marginBottom: 10,

      backgroundColor: colors.card,

      borderWidth: 1,
      borderColor: colors.border,

      borderRadius: 14,
    },

    chatIcon: {
      width: 44,
      height: 44,

      borderRadius: 12,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.primaryLight,

      marginRight: 12,
    },

    chatInfo: {
      flex: 1,
      minWidth: 0,
    },

    chatTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.text,
      marginBottom: 6,
    },

    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },

    metaText: {
      flex: 1,
      fontSize: 12,
      color: colors.secondaryText,
    },

    dateText: {
      marginTop: 4,
      fontSize: 11,
      color: colors.mutedText,
    },

    deleteButton: {
      width: 38,
      height: 38,

      alignItems: "center",
      justifyContent: "center",

      marginLeft: 8,
    },

    emptyState: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",

      paddingBottom: 80,
      paddingHorizontal: 30,
    },

    iconContainer: {
      width: 68,
      height: 68,

      borderRadius: 20,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor:
        colors.primaryLight,

      marginBottom: 18,
    },

    image: {
      width: 120,
      height: 120,
      marginTop: 10,
    },

    emptyTitle: {
      fontSize: 18,
      fontWeight: "650",
      color: colors.text,
      marginBottom: 7,
    },

    emptyText: {
      fontSize: 14,
      lineHeight: 21,
      textAlign: "center",
      color: colors.secondaryText,
    },

    centerState: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingBottom: 80,
    },

    stateText: {
      marginTop: 10,
      fontSize: 14,
      color: colors.secondaryText,
    },
  });