// Holds a reference to Clerk's getToken function, set once from _layout.jsx
let authTokenGetter = null;

export const setAuthTokenGetter = (fn) => {
  authTokenGetter = fn;
};

const getAuthHeaders = async () => {
  if (!authTokenGetter) return {};

  const token = await authTokenGetter();

  return token ? { Authorization: `Bearer ${token}` } : {};
};

const getBaseURL = () => {
  // Render (ya koi bhi deploy) ka backend URL yahan code me hardcode
  // karne ki jagah frontend/.env se aata hai:
  //   EXPO_PUBLIC_API_URL=https://your-service.onrender.com
  // Naya Render URL mile toh sirf .env me wahi line badlo.
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  const url = envUrl || "https://rag-document-oaes.onrender.com";
  return url.replace(/\/+$/, "");
};

export const API_BASE_URL = getBaseURL();

export const getDocuments = async () => {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(
    `${API_BASE_URL}/api/documents`,
    { headers: { ...authHeaders } }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch documents"
    );
  }

  return data;
};

export const uploadDocument = async (file) => {
  try {
    // Convert local PDF URI into Blob
    const fileResponse = await fetch(file.uri);

    if (!fileResponse.ok) {
      throw new Error("Unable to read selected PDF");
    }

    const blob = await fileResponse.blob();

    const formData = new FormData();

    formData.append("file", blob, file.name || "document.pdf");

    const authHeaders = await getAuthHeaders();

    const response = await fetch(
      `${API_BASE_URL}/api/documents/upload`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...authHeaders,
        },
        body: formData,
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to upload document"
      );
    }

    return data;
  } catch (error) {
    console.error("Upload API failed:", error);
    throw error;
  }
};

export const deleteDocument = async (documentId) => {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(
    `${API_BASE_URL}/api/documents/${documentId}`,
    {
      method: "DELETE",
      headers: { ...authHeaders },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to delete document"
    );
  }

  return data;
};

export const chatWithDocument = async ({
  question,
  conversationId = null,
  documentId,
  onToken,
  onComplete,
}) => {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(
    `${API_BASE_URL}/api/chat`,
    {
      method: "POST",
      headers: {
        Accept:
          "application/x-ndjson",
        "Content-Type":
          "application/json",
        ...authHeaders,
      },
      body: JSON.stringify({
        question,
        conversationId,
        documentId,
      }),
    }
  );

  if (!response.ok) {
    let data;

    try {
      data = await response.json();
    } catch {
      data = null;
    }

    throw new Error(
      data?.message ||
        "Failed to generate answer"
    );
  }

  if (!response.body) {
    throw new Error(
      "Streaming is not supported on this device."
    );
  }

  const reader =
    response.body.getReader();

  const decoder =
    new TextDecoder();

  let buffer = "";

  while (true) {
    const { value, done } =
      await reader.read();

    if (done) {
      break;
    }

    buffer += decoder.decode(
      value,
      { stream: true }
    );

    const lines =
      buffer.split("\n");

    buffer =
      lines.pop() || "";

    for (const line of lines) {
      if (!line.trim()) {
        continue;
      }

      let event;

      try {
        event = JSON.parse(line);
      } catch {
        continue;
      }

      if (
        event.type === "token"
      ) {
        if (onToken) {
          onToken(event.content);
        }
      }

      if (
        event.type === "done"
      ) {
        if (onComplete) {
          onComplete(event);
        }
      }

      if (
        event.type === "error"
      ) {
        throw new Error(
          event.message ||
            "Failed to generate answer"
        );
      }
    }
  }
};
export const getConversations = async () => {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(
    `${API_BASE_URL}/api/chat/conversations`,
    { headers: { ...authHeaders } }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch conversations"
    );
  }

  return data;
};

export const getConversationById = async (
  conversationId
) => {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(
    `${API_BASE_URL}/api/chat/conversations/${conversationId}`,
    { headers: { ...authHeaders } }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch conversation"
    );
  }

  return data;
};

export const deleteConversation = async (
  conversationId
) => {
  const authHeaders = await getAuthHeaders();

  const response = await fetch(
    `${API_BASE_URL}/api/chat/conversations/${conversationId}`,
    {
      method: "DELETE",
      headers: { ...authHeaders },
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to delete conversation"
    );
  }

  return data;
};