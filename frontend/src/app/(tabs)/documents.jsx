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
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import CustomAlert from "../../components/CustomAlert";

import {
  FileText,
  Plus,
  Trash2,
  RefreshCw,
} from "lucide-react-native";

import { useTheme } from "../../context/ThemeContext";

import {
  getDocuments,
  uploadDocument,
  deleteDocument,
} from "../../services/api";

export default function DocumentsScreen() {
  const { colors } = useTheme();

  const styles = createStyles(colors);

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [alert, setAlert] = useState({
    visible: false,
    title: "",
    message: "",
    type: "info",
    documentId: null,
  });
  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);

      const data = await getDocuments();

      setDocuments(data.documents || []);
    } catch (error) {
      console.error(
        "Loading documents failed:",
        error
      );

      setAlert({
        visible: true,
        title: "Unable to load documents",
        message: error.message,
        type: "info",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);

      const data = await getDocuments();

      setDocuments(data.documents || []);
    } catch (error) {
      setAlert({
        visible: true,
        title: "Refresh failed",
        message: error.message,
        type: "info",
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handlePickDocument = async () => {
    if (uploading) {
      return;
    }

    try {
      const result =
        await DocumentPicker.getDocumentAsync({
          type: "application/pdf",
          copyToCacheDirectory: true,
          multiple: false,
        });

      if (result.canceled) {
        return;
      }

      const file = result.assets?.[0];

      if (!file) {
        return;
      }

      await handleUpload(file);
    } catch (error) {
      console.error(
        "Document picker failed:",
        error
      );

      setAlert({
        visible: true,
        title: "Unable to select PDF",
        message: error.message,
        type: "info",
      });
    }
  };

  const handleUpload = async (file) => {
    try {
      setUploading(true);

      await uploadDocument(file);

      await loadDocuments();

      setAlert({
        visible: true,
        title: "Upload complete",
        message: `${file.name} has been added successfully.`,
        type: "info",
      });
    } catch (error) {
      console.error(
        "Document upload failed:",
        error
      );

      setAlert({
        visible: true,
        title: "Upload failed",
        message: error.message,
        type: "info",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = (document) => {
  setAlert({
    visible: true,
    title: "Delete document?",
    message: `Are you sure you want to delete "${document.originalName}"?`,
    type: "delete",
    documentId: document._id,
  });
};

  const confirmDelete = async (documentId) => {
    try {
      await deleteDocument(documentId);

      setDocuments((current) =>
        current.filter(
          (document) =>
            document._id !== documentId
        )
      );
    } catch (error) {
      console.error(
        "Document deletion failed:",
        error
      );

      setAlert({
        visible: true,
        title: "Delete failed",
        message: error.message,
        type: "info",
      });
    }
  };

  const renderDocument = ({ item }) => {
    const isProcessing =
      item.status === "processing";

    const isFailed =
      item.status === "failed";

    const handleOpenDocument = () => {
      if (isProcessing || isFailed) {
        return;
      }

      router.push({
        pathname: "/chat",
        params: {
          documentId: item._id,
          documentName: item.originalName,
          from: "documents",
        },
      });
    };

    return (
      <Pressable
        style={styles.documentCard}
        onPress={handleOpenDocument}
        disabled={isProcessing || isFailed}
      >
        <View style={styles.documentIcon}>
          <FileText
            size={23}
            color={colors.primary}
            strokeWidth={2}
          />
        </View>

        <View style={styles.documentInfo}>
          <Text
            style={styles.documentName}
            numberOfLines={1}
          >
            {item.originalName}
          </Text>

          <View style={styles.metaRow}>
            <Text style={styles.metaText}>
              {item.totalPages || 0}{" "}
              {item.totalPages === 1
                ? "page"
                : "pages"}
            </Text>

            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    isFailed
                      ? colors.danger
                      : isProcessing
                        ? "#F59E0B"
                        : colors.success,
                },
              ]}
            />

            {/* <Text
            style={[
              styles.metaText,
              {
                color: isFailed
                  ? colors.danger
                  : isProcessing
                  ? "#D97706"
                  : colors.success,
              },
            ]}
          >
            {isProcessing
              ? "Processing"
              : isFailed
              ? "Failed"
              : "Ready"}
          </Text> */}
          </View>
        </View>

        <Pressable
          onPress={(event) => {
            event.stopPropagation();
            handleDelete(item);
          }}
          style={styles.deleteButton}
          hitSlop={8}
        >
          <Trash2
            size={19}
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
            size="large"
            color={colors.primary}
          />

          <Text style={styles.stateText}>
            Loading documents...
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyState}>
        <View style={styles.iconContainer}>
          <Image
            source={require("../../../assets/document.png")}
            style={styles.image}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.emptyTitle}>
          No documents yet
        </Text>

        <Text style={styles.emptyText}>
          Upload your first PDF to start
          chatting with your documents.
        </Text>

        <Pressable
          style={styles.emptyUploadButton}
          onPress={handlePickDocument}
        >
          <Plus
            size={18}
            color="#FFFFFF"
            strokeWidth={2.2}
          />

          <Text style={styles.emptyUploadText}>
            Upload PDF
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>
            Your Documents
          </Text>

          <Text style={styles.subtitle}>
            Upload a PDF and start asking questions.
          </Text>
        </View>

        <Pressable
          style={[
            styles.addButton,
            uploading && styles.disabledButton,
          ]}
          onPress={handlePickDocument}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator
              size="large"
              color={colors.primary}
            />
          ) : (
            <Plus
              size={21}
              color={colors.primary}
              strokeWidth={2.2}
            />
          )}
        </Pressable>
      </View>

      {uploading && (
        <View style={styles.uploadingBar}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />

          <Text style={styles.uploadingText}>
            Uploading and processing PDF...
          </Text>
        </View>
      )}

      {!loading && documents.length > 0 ? (
        <FlatList
          data={documents}
          keyExtractor={(item) => item._id}
          renderItem={renderDocument}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.documentCount}>
                {documents.length}{" "}
                {documents.length === 1
                  ? "document"
                  : "documents"}
              </Text>

              <Pressable
                onPress={handleRefresh}
                hitSlop={8}
              >
                <RefreshCw
                  size={17}
                  color={colors.secondaryText}
                />
              </Pressable>
            </View>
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

            onConfirm: async () => {
              const documentId =
                alert.documentId;

              setAlert((current) => ({
                ...current,
                visible: false,
              }));

              await confirmDelete(documentId);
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
      paddingRight: 18,
    },

    title: {
      fontSize: 27,
      fontWeight: "700",
      color: colors.text,
      letterSpacing: -0.5,
    },

    subtitle: {
      marginTop: 7,
      maxWidth: 280,
      fontSize: 14,
      lineHeight: 20,
      color: colors.secondaryText,
    },

    addButton: {
      width: 44,
      height: 44,
      borderRadius: 33,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor: colors.primaryLight,

      borderWidth: 1,
      borderColor: colors.border,
    },

    disabledButton: {
      opacity: 0.6,
    },

    uploadingBar: {
      flexDirection: "row",
      alignItems: "center",

      marginTop: 18,
      paddingVertical: 11,
      paddingHorizontal: 14,

      borderRadius: 12,

      backgroundColor: colors.primaryLight,
      borderWidth: 1,
      borderColor: colors.border,

      gap: 10,
    },

    uploadingText: {
      flex: 1,
      fontSize: 13,
      color: colors.text,
      fontWeight: "500",
    },

    listContent: {
      paddingTop: 24,
      paddingBottom: 30,
    },

    listHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },

    documentCount: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.secondaryText,
    },

    documentCard: {
      minHeight: 76,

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

    documentIcon: {
      width: 44,
      height: 44,

      borderRadius: 12,

      alignItems: "center",
      justifyContent: "center",

      backgroundColor: colors.primaryLight,

      marginRight: 12,
    },

    documentInfo: {
      flex: 1,
      minWidth: 0,
    },

    documentName: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.text,
      marginBottom: 7,
    },

    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },

    metaText: {
      fontSize: 12,
      color: colors.secondaryText,
    },

    statusDot: {
      width: 20,
      height: 20,
      borderRadius: 33,
      marginLeft: 3,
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
      width: 120,
      height: 120,

      alignItems: "center",
      justifyContent: "center",

      marginBottom: 18,
    },

    image: {
      width: 120,
      height: 120,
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
      maxWidth: 300,
    },

    emptyUploadButton: {
      height: 46,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 18,
      borderRadius: 42,

      backgroundColor: colors.border,

      gap: 8,

      marginTop: 22,
    },

    emptyUploadText: {
      fontSize: 14,
      fontWeight: "600",
      color: "#FFFFFF",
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