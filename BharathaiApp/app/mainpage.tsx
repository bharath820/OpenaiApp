import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Clipboard,
  Modal,
  Animated,
  Dimensions,
  Alert,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BaseUrl } from "../config/config.js";
import { router } from "expo-router";
import { auth } from "../config/firebase";
import { signInWithCredential, GoogleAuthProvider } from "firebase/auth";
import Constants from "expo-constants";

const SCREEN_WIDTH = Dimensions.get("window").width;

const ChatScreen = () => {
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const [currentInput, setCurrentInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const scrollViewRef = useRef(null);
  const [user, setUser] = useState(null);
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const drawerAnimation = useRef(new Animated.Value(-SCREEN_WIDTH * 0.75)).current;

  useEffect(() => {
    // Load conversations on mount and when user logs in
    const loadData = async () => {
      const token = await AsyncStorage.getItem("authToken");
      if (token) {
        await loadConversations();
        const u = await AsyncStorage.getItem("user");
        if (u) {
          setUser(JSON.parse(u));
        }
      }
    };
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  

  // ✅ Lazy load Google Sign-In module (only in development builds, not Expo Go)
  const [googleSignInModule, setGoogleSignInModule] = useState(null);
  const [isNativeModuleAvailable, setIsNativeModuleAvailable] = useState(false);

  useEffect(() => {
    const loadGoogleSignIn = async () => {
      // Check if we're in a development build (not Expo Go)
      const isDevBuild = Constants.executionEnvironment !== "storeClient" && 
                         Constants.appOwnership !== "expo";
      
      if (isDevBuild && Platform.OS !== 'web') {
        try {
          const { GoogleSignin, statusCodes } = await import("@react-native-google-signin/google-signin");
          const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
          if (webClientId) {
            GoogleSignin.configure({
              webClientId: webClientId,
              offlineAccess: true,
              forceCodeForRefreshToken: true,
            });
          }
          setGoogleSignInModule({ GoogleSignin, statusCodes });
          setIsNativeModuleAvailable(true);
        } catch (error) {
          console.warn("Google Sign-In native module not available:", error);
          setIsNativeModuleAvailable(false);
        }
      } else {
        setIsNativeModuleAvailable(false);
      }
    };
    loadGoogleSignIn();
  }, []);
  // Define before usage to avoid 'used before assigned'
  const fetchGoogleUser = useCallback(
    async (firebaseIdToken, userData) => {
      try {
        setGoogleLoading(true);
        const backendRes = await fetch(`${BaseUrl}/api/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken: firebaseIdToken,
            email: userData.email,
            name: userData.name,
            picture: userData.picture,
          }),
        });

        const data = await backendRes.json();

        if (backendRes.ok && data.token) {
          await AsyncStorage.setItem("authToken", data.token);
          await AsyncStorage.setItem("user", JSON.stringify(data.user || userData));
          setUser(data.user || userData);
          Alert.alert("Success", `Welcome ${userData.name || "User"}!`);
          setAuthModalVisible(false);
          await loadConversations();
        } else {
          Alert.alert("Login failed", data.message || "Could not verify account.");
        }
      } catch (error) {
        console.error("❌ Google sign-in error:", error);
        Alert.alert("Error", (error as any).message || "Something went wrong.");
      } finally {
        setGoogleLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (currentConversationId) loadMessages(currentConversationId);
  }, [currentConversationId]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  useEffect(() => {
    const fetchUser = async () => {
      const u = await AsyncStorage.getItem("user");
      if (u) {
        const userData = JSON.parse(u);
        setUser(userData);
        console.log("👤 User loaded:", { email: userData.email, name: userData.name });
      }
    };
    fetchUser();
    // Also load conversations when user is fetched
    const token = AsyncStorage.getItem("authToken");
    token.then(t => {
      if (t) {
        loadConversations();
      }
    });
  }, [drawerVisible, authModalVisible]);

  // ---------- Google Auth (Firebase) ----------
  
// (moved above)


  // ---------- rest of your app methods (unchanged) ----------
  const loadConversations = async () => {
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token) {
        console.log("⚠️ No token, skipping conversation load");
        return;
      }
      
      console.log("📥 Loading conversations for user...");
      const res = await fetch(`${BaseUrl}/api/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.conversations || []).map((c: any) => ({
          id: c._id,
          title: c.title || "New Chat",
          createdAt: new Date(c.createdAt),
          updatedAt: new Date(c.updatedAt),
        }));
        setConversations(mapped);
        console.log(`✅ Loaded ${mapped.length} conversations`);
        
        // Set first conversation as active if none is selected
        if (!currentConversationId && mapped.length > 0) {
          setCurrentConversationId(mapped[0].id);
        }
      } else {
        console.error("❌ Failed to load conversations:", res.status);
        setConversations([]);
      }
    } catch (err) {
      console.error("❌ Error loading conversations:", err);
      setError("Failed to load conversations" as any);
      setConversations([]);
    }
  };

  const loadMessages = async (convId: string) => {
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token || !convId) {
        setMessages([]);
        return;
      }
      
      console.log("📥 Loading messages for conversation:", convId);
      const res = await fetch(`${BaseUrl}/api/conversations/${convId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (res.ok) {
        const data = await res.json();
        const mappedMsgs = (data.messages || []).map((m: any) => ({
          id: m._id || m.id || Date.now().toString(),
          content: m.content,
          role: m.role,
          timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
          imageUrl: m.imageUrl,
          isImage: m.isImage,
        }));
        setMessages(mappedMsgs);
        messagesRef.current = mappedMsgs;
        console.log(`✅ Loaded ${mappedMsgs.length} messages`);
      } else {
        console.error("❌ Failed to load messages:", res.status);
        setMessages([]);
      }
    } catch (err) {
      console.error("❌ Error loading messages:", err);
      setMessages([]);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      console.log("🚀 Starting Google Sign-In...");
      setGoogleLoading(true);

      // Only work on native platforms (Android/iOS), not web
      if (Platform.OS === 'web') {
        Alert.alert("Error", "Google Sign-In is not available on web. Please use the mobile app.");
        setGoogleLoading(false);
        return;
      }

      // Check if native module is available
      if (!isNativeModuleAvailable || !googleSignInModule) {
        Alert.alert(
          "Development Build Required",
          "Google Sign-In requires a development build. Please rebuild the app using:\n\nnpx expo prebuild\nnpx expo run:android\n\nOr use EAS Build to create a development build."
        );
        setGoogleLoading(false);
        return;
      }

      const { GoogleSignin, statusCodes } = googleSignInModule;

      // Check if your device supports Google Play
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      
      // Get the user's ID token
      const { idToken } = await GoogleSignin.signIn();
      
      // Create a Google credential with the token
      const googleCredential = GoogleAuthProvider.credential(idToken);
      
      // Sign-in the user with the credential
      const userCredential = await signInWithCredential(auth, googleCredential);
      const user = userCredential.user;
      
      if (!user?.email) {
        throw new Error("No user email found");
      }

      // Get the Firebase ID token
      const firebaseIdToken = await user.getIdToken();
      
      // Prepare user data
      const userData = {
        email: user.email,
        name: user.displayName || user.email.split("@")[0],
        picture: user.photoURL || null,
      };

      // Store user data locally
      await AsyncStorage.setItem("user", JSON.stringify(userData));

      // Send Firebase ID token to backend
      await fetchGoogleUser(firebaseIdToken, userData);
    } catch (error) {
      console.error("❌ Google Sign-In Error:", error);
      
      if (googleSignInModule && error.code === googleSignInModule.statusCodes.SIGN_IN_CANCELLED) {
        console.log("User cancelled Google Sign-In");
      } else if (googleSignInModule && error.code === googleSignInModule.statusCodes.IN_PROGRESS) {
        console.log("Google Sign-In already in progress");
      } else if (googleSignInModule && error.code === googleSignInModule.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        Alert.alert("Error", "Google Play Services not available. Please update Google Play Services.");
      } else {
        Alert.alert("Error", error.message || "Failed to sign in with Google");
      }
      setGoogleLoading(false);
    }
  };
  const createNewConversation = async () => {
    try {
      const token = await AsyncStorage.getItem("authToken");
      const res = await fetch(`${BaseUrl}/api/conversations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: "New Chat" }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentConversationId(data.conversation._id);
        setMessages([]);
        setDrawerVisible(false);
        await loadConversations();
      }
    } catch {
      setError("Could not create conversation");
    }
  };

  const selectConversation = (convId) => {
    setCurrentConversationId(convId);
    setDrawerVisible(false);
  };

  const deleteConversation = async (convId) => {
    try {
      const token = await AsyncStorage.getItem("authToken");
      await fetch(`${BaseUrl}/api/conversations/${convId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      await loadConversations();
      const remaining = conversations.filter((c) => c.id !== convId);
      if (remaining.length) setCurrentConversationId(remaining[0].id);
      else {
        setCurrentConversationId(null);
        setMessages([]);
      }
    } catch {
      setError("Error deleting conversation");
    }
  };

  const sendMessage = async (content) => {
    if (!content.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token) {
        setIsLoading(false);
        setAuthModalVisible(true);
        setError("Please log in to continue");
        return;
      }
      let convId = currentConversationId;
      if (!convId) {
        const res = await fetch(`${BaseUrl}/api/conversations`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ title: "New Chat" }),
        });
        if (!res.ok) throw new Error("Failed to create conversation");
        const data = await res.json();
        convId = data.conversation._id;
        setCurrentConversationId(convId);
        setMessages([]);
      }

      const userMessage = {
        id: Date.now().toString(),
        content: content.trim(),
        role: "user",
        timestamp: new Date(),
      };
      setMessages((prev) => {
        const next = [...prev, userMessage];
        messagesRef.current = next;
        return next;
      });
      setCurrentInput("");

      const cleaned = content.trim();
      const isImagePrompt =
        cleaned.toLowerCase().startsWith("/image") ||
        cleaned.toLowerCase().includes("generate image") ||
        cleaned.toLowerCase().includes("draw") ||
        cleaned.toLowerCase().includes("create image");

      if (isImagePrompt) {
        const promptText = cleaned
          .replace(/^\/image\s*/i, "")
          .replace(/^generate image\s*/i, "")
          .replace(/^draw\s+/i, "")
          .replace(/^create image\s*/i, "")
          .trim();

        const res = await fetch(`${BaseUrl}/api/generate-image`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ prompt: promptText, conversationId: convId }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Image generation failed");
        const imgMsg = {
          ...data.message,
          timestamp: data.message?.timestamp ? new Date(data.message.timestamp) : new Date(),
        };
        setMessages((prev) => {
          const next = [...prev, imgMsg];
          messagesRef.current = next;
          return next;
        });
      } else {
        // Build chat history from messagesRef.current which includes the user message we just added
        // Wait a moment for state to update, then build chat history
        await new Promise(resolve => setTimeout(resolve, 10)); // Small delay to ensure ref is updated
        
        // Build chat history from all messages (including the one we just added)
        const allMessages = messagesRef.current || [];
        const chatHistory = allMessages.map((m: any) => ({ 
          role: m.role, 
          content: m.content 
        }));

        // Critical: Ensure we have at least one user message
        if (chatHistory.length === 0) {
          chatHistory.push({
            role: "user",
            content: content.trim()
          });
        }

        // Double-check: Make sure last message is the user's current message
        const lastMsg = chatHistory[chatHistory.length - 1];
        if (!lastMsg || lastMsg.role !== "user" || lastMsg.content !== content.trim()) {
          chatHistory.push({
            role: "user",
            content: content.trim()
          });
        }

        console.log("📤 Sending to API:", { 
          messageCount: chatHistory.length, 
          conversationId: convId,
          lastMessage: chatHistory[chatHistory.length - 1],
          hasUserMessage: chatHistory.some((m: any) => m.role === "user")
        });

        if (chatHistory.length === 0) {
          throw new Error("Cannot send empty message array");
        }

        const res = await fetch(`${BaseUrl}/api/generate-text`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ messages: chatHistory, conversationId: convId }),
        });

        const data = await res.json();
        if (!res.ok) {
          console.error("❌ API Error:", data);
          throw new Error(data.error || data.message || "Text generation failed");
        }
        
        console.log("✅ API Response received:", { hasMessage: !!data.message });
        const assistantMsg = {
          id: data.message?.id || `assistant_${Date.now()}`,
          content: data.message?.content || data.result || "No response",
          role: "assistant",
          timestamp: data.message?.timestamp ? new Date(data.message.timestamp) : new Date(),
          isImage: false,
        };
        setMessages((prev) => {
          const next = [...prev, assistantMsg];
          messagesRef.current = next;
          return next;
        });
      }

      await loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsLoading(false);
    }
  };

  // UI helpers
  const handleSuggestionPress = (s) => sendMessage(s);
  const handleCopy = (t) => Clipboard.setString(t);
  const toggleDrawer = () => {
    if (drawerVisible) {
      Animated.timing(drawerAnimation, { toValue: -SCREEN_WIDTH * 0.75, duration: 300, useNativeDriver: true }).start(() => setDrawerVisible(false));
    } else {
      setDrawerVisible(true);
      Animated.timing(drawerAnimation, { toValue: 0, duration: 300, useNativeDriver: true }).start();
    }
  };

  // ---------------------------
  // Render
  // ---------------------------
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuButton} onPress={toggleDrawer}>
          <Icon name="menu-outline" size={28} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>BharatAI</Text>
        <TouchableOpacity style={styles.signupButton} onPress={() => setAuthModalVisible(true)}>
          <Text style={styles.signupText}>Sign up</Text>
        </TouchableOpacity>
      </View>

      {/* Drawer Modal */}
      <Modal visible={drawerVisible} transparent animationType="none" onRequestClose={toggleDrawer}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={toggleDrawer}>
          <Animated.View style={[styles.drawerContainer, { transform: [{ translateX: drawerAnimation }] }]}>
            <TouchableOpacity activeOpacity={1}>
              <View style={styles.drawerContent}>
                <View style={styles.searchRow}>
                  <Icon name="search" size={22} color="#999" style={{ marginRight: 8 }} />
                  <TextInput style={styles.searchInput} placeholder="Search" placeholderTextColor="#aaa" editable={user !== null} />
                  <TouchableOpacity>
                    <Icon name="create-outline" size={22} color="#ccc" />
                  </TouchableOpacity>
                </View>

                {user ? (
                  <>
                    <TouchableOpacity style={styles.menuListItem} onPress={createNewConversation}>
                      <Icon name="create-outline" size={21} color="#fff" style={{ marginRight: 10 }} />
                      <Text style={styles.menuListItemText}>New chat</Text>
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <ScrollView style={styles.conversationsList}>
                      {conversations.length === 0 ? (
                        <Text style={{ color: "#888", padding: 8, textAlign: "center" }}>No chats yet</Text>
                      ) : (
                        conversations.map((conv) => (
                          <View key={conv.id} style={styles.menuListItem}>
                            <TouchableOpacity style={{ flex: 1, flexDirection: "row", alignItems: "center" }} onPress={() => selectConversation(conv.id)}>
                              <Icon name="chatbubble-outline" size={16} color="#ccc" style={{ marginRight: 6 }} />
                              <Text style={styles.conversationTitle} numberOfLines={1} ellipsizeMode="tail">{conv.title}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.deleteButton} onPress={() => deleteConversation(conv.id)}>
                              <Icon name="trash-outline" size={16} color="#999" />
                            </TouchableOpacity>
                          </View>
                        ))
                      )}
                    </ScrollView>

                    <View style={styles.drawerFooter}>
                      <View style={styles.profileContainer}>
                        <View style={styles.profileAvatar}>
                          <Text style={styles.profileInitial}>
                            {(user?.name ? user.name[0] : (user?.email || "G")[0]).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.profileInfo}>
                          <Text style={styles.profileName}>{user?.name || user?.email?.split("@")[0] || "User"}</Text>
                          <Text style={styles.profileEmail}>{user?.email || "No email"}</Text>
                        </View>
                      </View>
                      <TouchableOpacity style={styles.logoutButton} onPress={async () => {
                        await AsyncStorage.multiRemove(["authToken", "user"]);
                        setUser(null);
                        setConversations([]);
                        setMessages([]);
                        setCurrentConversationId(null);
                        setDrawerVisible(false);
                        setAuthModalVisible(true);
                      }}>
                        <Text style={styles.logoutText}>Logout</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.drawerFooter}>
                      <View style={styles.profileContainer}>
                        <View style={styles.profileAvatar}><Text style={styles.profileInitial}>B</Text></View>
                        <View style={styles.profileInfo}>
                          <Text style={styles.profileName}>Guest</Text>
                          <Text style={styles.profileEmail}>Sign in to access features</Text>
                        </View>
                      </View>
                      <TouchableOpacity style={styles.logoutButton} onPress={() => { setDrawerVisible(false); setAuthModalVisible(true); }}>
                        <Text style={styles.logoutText}>Log in or sign up</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            </TouchableOpacity>
          </Animated.View>
        </TouchableOpacity>
      </Modal>

      {/* Auth Modal */}
      <Modal visible={authModalVisible} transparent animationType="fade" onRequestClose={() => setAuthModalVisible(false)}>
        <View style={styles.authModalOverlay}>
          <View style={styles.authModalContainer}>
            <TouchableOpacity style={styles.authCloseButton} onPress={() => setAuthModalVisible(false)}>
              <Icon name="close" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.authPromptText}>Create an account for more</Text>
            <Text style={styles.authSubText}>Log in or sign up to access chat history, create images, and more.</Text>

            <TouchableOpacity
              style={styles.socialBtn}
              disabled={googleLoading}
              onPress={handleGoogleSignIn}
            >
              {googleLoading ? (
                <ActivityIndicator size="small" color="#222" style={{ marginRight: 12 }} />
              ) : (
                <Icon name="logo-google" size={22} color="#222" style={{ marginRight: 10 }} />
              )}
              <Text style={styles.socialText}>Continue with Google</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.signupOptionButton} onPress={() => {
              setAuthModalVisible(false);
              router.push("/signup");
            }}>
              <Text style={styles.signupOptionText}>Sign up</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.loginOptionButton} onPress={() => {
              setAuthModalVisible(false);
              router.push("/signup");
            }}>
              <Text style={styles.loginOptionText}>Log in</Text>
            </TouchableOpacity>

            {error ? <Text style={{ color: "#ff6666", marginTop: 8 }}>{error}</Text> : null}
          </View>
        </View>
      </Modal>

      {/* Chat Area (unchanged) */}
      <KeyboardAvoidingView style={styles.chatContainer} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
        <ScrollView style={styles.messagesContainer} contentContainerStyle={styles.messagesContent} ref={scrollViewRef} onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })} showsVerticalScrollIndicator={false}>
          {messages.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.welcomeTitle}>What can I help with?</Text>
              <View style={styles.suggestionsContainer}>
                <View style={styles.suggestionRow}>
                  <TouchableOpacity style={styles.suggestionChip} onPress={() => handleSuggestionPress("Help me write")}>
                    <Icon name="create-outline" size={20} color="#fff" />
                    <Text style={styles.suggestionText}>Help me write</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.suggestionChip} onPress={() => handleSuggestionPress("Brainstorm ideas")}>
                    <Icon name="bulb-outline" size={20} color="#FFD700" />
                    <Text style={styles.suggestionText}>Brainstorm</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.suggestionRow}>
                  <TouchableOpacity style={styles.suggestionChip} onPress={() => handleSuggestionPress("Summarize text")}>
                    <Icon name="document-text-outline" size={20} color="#FF8C00" />
                    <Text style={styles.suggestionText}>Summarize text</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.suggestionChip} onPress={() => handleSuggestionPress("More options")}>
                    <Text style={styles.suggestionText}>More</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : (
            <>
              {messages.map((m) => (
                <View key={m.id} style={styles.messageRow}>
                  <View style={[styles.avatar, m.role === "user" ? styles.userAvatar : styles.botAvatar]}>
                    {m.role === "user" ? <Icon name="person" size={18} color="#fff" /> : <Text style={styles.botAvatarText}>B</Text>}
                  </View>
                  <View style={styles.messageContentWrapper}>
                    <View style={styles.messageHeader}>
                      <Text style={styles.messageSender}>{m.role === "user" ? "You" : "BharatAI"}</Text>
                      <TouchableOpacity onPress={() => handleCopy(m.content)} style={styles.copyButton}>
                        <Icon name="copy-outline" size={16} color="#666" />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.messageText}>{m.content}</Text>
                    {m.isImage && m.imageUrl && <Image source={{ uri: `${BaseUrl}/api/image-proxy?url=${encodeURIComponent(m.imageUrl)}` }} style={styles.messageImage} resizeMode="contain" />}
                    <Text style={styles.messageTime}>{m.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
                  </View>
                </View>
              ))}

              {isLoading && (
                <View style={styles.messageRow}>
                  <View style={[styles.avatar, styles.botAvatar]}>
                    <Text style={styles.botAvatarText}>B</Text>
                  </View>
                  <View style={styles.messageContentWrapper}>
                    <Text style={styles.messageSender}>BharatAI</Text>
                    <View style={styles.loadingDots}>
                      <View style={[styles.dot, styles.dot1]} />
                      <View style={[styles.dot, styles.dot2]} />
                      <View style={[styles.dot, styles.dot3]} />
                    </View>
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>

        <View style={styles.inputWrapper}>
          {error && <Text style={styles.errorText}>{error}</Text>}
          <View style={styles.inputContainer}>
            <TouchableOpacity style={styles.attachButton}><Icon name="camera-outline" size={24} color="#666" /></TouchableOpacity>
            <TextInput value={currentInput} onChangeText={setCurrentInput} placeholder="Ask anything" placeholderTextColor="#999" editable={!isLoading} style={styles.textInput} multiline maxLength={2000} />
            {currentInput.trim() ? (
              <TouchableOpacity onPress={() => sendMessage(currentInput)} disabled={isLoading} style={styles.sendButton}><Icon name="arrow-up" size={20} color="#fff" /></TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.micButton}><Icon name="mic-outline" size={24} color="#666" /></TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

export default ChatScreen;

// Styles (same as you already had) + small additions for socialBtn/socialText
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#ffffff" },
  menuButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: "600", color: "#000", flex: 1, textAlign: "center" },
  signupButton: { backgroundColor: "#fff", paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: "#e0e0e0" },
  signupText: { fontSize: 14, fontWeight: "500", color: "#000" },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0, 0, 0, 0.5)" },
  drawerContainer: { position: "absolute", left: 0, top: 0, bottom: 0, width: SCREEN_WIDTH * 0.75, backgroundColor: "#1a1a1a" },
  drawerContent: { flex: 1, paddingTop: 50, paddingHorizontal: 16 },
  newChatButton: { flexDirection: "row", alignItems: "center", backgroundColor: "#2a2a2a", padding: 12, borderRadius: 8, marginBottom: 20 },
  newChatText: { color: "#fff", fontSize: 16, marginLeft: 8, fontWeight: "500" },
  conversationsList: { flex: 1, marginBottom: 20 },
  conversationItemWrapper: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  conversationItem: { flex: 1, flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 8 },
  conversationItemActive: { backgroundColor: "#2a2a2a" },
  conversationTitle: { color: "#ccc", fontSize: 14, marginLeft: 8, flex: 1 },
  deleteButton: { padding: 8 },
  divider: { height: 1, backgroundColor: "#333", marginVertical: 16 },
  menuItem: { paddingVertical: 14 },
  menuItemText: { color: "#ccc", fontSize: 16 },
  drawerFooter: { borderTopWidth: 1, borderColor: "#333", paddingTop: 16, paddingBottom: 20 },
  footerText: { color: "#999", fontSize: 12, marginBottom: 12, lineHeight: 18 },

  loginButton: { backgroundColor: "#fff", padding: 12, borderRadius: 25, alignItems: "center" },
  loginButtonText: { color: "#000", fontSize: 14, fontWeight: "600" },

  chatContainer: { flex: 1 },
  messagesContainer: { flex: 1 },
  messagesContent: { flexGrow: 1, paddingHorizontal: 16 },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 120 },
  welcomeTitle: { fontSize: 32, fontWeight: "600", color: "#000", marginBottom: 40, textAlign: "center" },
  suggestionsContainer: { width: "100%", paddingHorizontal: 20 },
  suggestionRow: { flexDirection: "row", justifyContent: "center", marginBottom: 12, gap: 12 },
  suggestionChip: { flexDirection: "row", alignItems: "center", backgroundColor: "#2f2f2f", paddingHorizontal: 18, paddingVertical: 12, borderRadius: 25, gap: 8, minWidth: 140 },
  suggestionText: { color: "#fff", fontSize: 14, fontWeight: "500" },
  messageRow: { flexDirection: "row", marginVertical: 12, alignItems: "flex-start" },
  avatar: { width: 32, height: 32, borderRadius: 16, justifyContent: "center", alignItems: "center", marginRight: 12, marginTop: 4 },
  userAvatar: { backgroundColor: "#5B5FC7" },
  botAvatar: { backgroundColor: "#10A37F" },
  botAvatarText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  messageContentWrapper: { flex: 1 },
  messageHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  messageSender: { fontSize: 14, fontWeight: "600", color: "#000" },
  copyButton: { padding: 4 },
  messageText: { fontSize: 16, lineHeight: 24, color: "#000", marginBottom: 4 },
  messageImage: { width: "100%", height: 200, borderRadius: 12, marginTop: 8, marginBottom: 8 },
  messageTime: { fontSize: 12, color: "#999", marginTop: 4 },
  loadingDots: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#999" },
  dot1: { opacity: 0.4 }, dot2: { opacity: 0.6 }, dot3: { opacity: 0.8 },

  inputWrapper: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#ffffff" },
  inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#f5f5f5", borderRadius: 25, paddingHorizontal: 8, paddingVertical: 4, minHeight: 50 },
  attachButton: { padding: 8 },
  textInput: { flex: 1, fontSize: 16, color: "#000", paddingHorizontal: 12, paddingVertical: 8, maxHeight: 120 },
  sendButton: { backgroundColor: "#000", width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center", marginLeft: 4 },
  micButton: { padding: 8 },
  errorText: { color: "#ff3b30", fontSize: 12, marginBottom: 8, textAlign: "center" },

  authModalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.8)", justifyContent: "flex-end" },
  authModalContainer: { backgroundColor: "#151515", paddingHorizontal: 24, paddingTop: 24, paddingBottom: 36, borderTopLeftRadius: 28, borderTopRightRadius: 28, alignItems: "center" },
  authCloseButton: { alignSelf: "flex-end", marginBottom: 12 },
  authPromptText: { fontSize: 22, color: "#fff", fontWeight: "700", marginBottom: 10, alignSelf: "center" },
  authSubText: { color: "#ccc", fontSize: 15, marginBottom: 28, textAlign: "center" },

  // social button styles
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    width: "100%",
    justifyContent: "center",
    borderRadius: 25,
    paddingVertical: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  socialText: { color: "#222", fontSize: 17, fontWeight: "600" },

  googleButton: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", width: "100%", justifyContent: "center", borderRadius: 25, paddingVertical: 14, marginBottom: 14 },
  googleButtonText: { color: "#222", fontSize: 17, fontWeight: "600" },
  signupOptionButton: { backgroundColor: "#444", width: "100%", borderRadius: 25, paddingVertical: 14, marginBottom: 12, alignItems: "center" },
  signupOptionText: { color: "#eee", fontSize: 16, fontWeight: "500" },
  loginOptionButton: { backgroundColor: "transparent", width: "100%", borderRadius: 25, paddingVertical: 14, alignItems: "center" },
  loginOptionText: { color: "#fff", fontSize: 16, fontWeight: "500" },

  searchRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#232327", borderRadius: 18, paddingHorizontal: 14, marginBottom: 18, height: 40 },
  searchInput: { flex: 1, color: "#fff", fontSize: 16 },
  menuListItem: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderRadius: 8, marginBottom: 4 },
  menuListItemText: { color: "#fff", fontSize: 16, fontWeight: "500" },
  profileContainer: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  profileAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#10A37F", alignItems: "center", justifyContent: "center", marginRight: 10 },
  profileInitial: { color: "#fff", fontWeight: "bold", fontSize: 18 },
  profileInfo: { flexDirection: "column" },
  profileName: { color: "#fff", fontWeight: "700", fontSize: 15 },
  profileEmail: { color: "#ccc", fontSize: 13, marginTop: 2 },
  logoutButton: { backgroundColor: "#fff", marginTop: 8, borderRadius: 25, paddingHorizontal: 16, paddingVertical: 8, alignItems: "center" },
  logoutText: { color: "#000", fontWeight: "600", fontSize: 15 },
});
