import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book-cover';
import { WIDE_BREAKPOINT } from '@/constants/okuboxd-theme';
import { useLibrary } from '@/context/library-context';
import { useOkuboxdTheme } from '@/hooks/use-okuboxd-theme';
import {
  AssistantMessage,
  generateAssistantReply,
  getWelcomeMessage,
  resolveGeminiKey,
} from '@/services/ai-assistant';
import { cacheBooks } from '@/services/book-cache';
import { loadGeminiApiKey, saveGeminiApiKey } from '@/services/storage';
import { Book } from '@/types/book';
import { formatBookTitle } from '@/utils/format-title';

const QUICK_PROMPTS = [
  'Bugün ne okumalıyım?',
  'Türk edebiyatından bir klasik öner',
  'Ruh halime göre kitap öner',
  'Okuduğum kitap için blog fikri ver',
];

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
let msgSeq = 0;
const nextMsgId = (prefix: string) => `${prefix}_${++msgSeq}`;

const FAIRY_MOTES = [
  { id: 'm1', symbol: '✦', left: '12%', top: '18%', size: 11, delay: 0, duration: 3400 },
  { id: 'm2', symbol: '✧', left: '78%', top: '26%', size: 10, delay: 700, duration: 4100 },
  { id: 'm3', symbol: '·', left: '46%', top: '44%', size: 18, delay: 1200, duration: 3600 },
  { id: 'm4', symbol: '✦', left: '84%', top: '62%', size: 9, delay: 400, duration: 4500 },
  { id: 'm5', symbol: '✧', left: '22%', top: '74%', size: 11, delay: 1600, duration: 3900 },
] as const;

const OKUMEOW_CAT_LOGO = require('../../assets/images/cat-logo.png');

/** High-resolution Okumeow cat emblem used for the chatbot launcher and header. */
function OkumeowCatSprite({ size }: { size: number }) {
  return (
    <Image
      source={OKUMEOW_CAT_LOGO}
      style={{ width: size, height: size }}
      contentFit="contain"
    />
  );
}

/** Single floating fairy-dust mote inside the enchanted chat chamber. */
function FairyMote({
  symbol,
  left,
  top,
  size,
  delay,
  duration,
}: {
  symbol: string;
  left: `${number}%`;
  top: `${number}%`;
  size: number;
  delay: number;
  duration: number;
}) {
  const [drift] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(drift, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [drift, delay, duration]);

  const opacity = drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, 0.72, 0.2] });
  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [6, -14] });

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        styles.mote,
        { left, top, fontSize: size, opacity, transform: [{ translateY }] },
      ]}>
      {symbol}
    </Animated.Text>
  );
}

export function AiAssistantWidget() {
  const colors = useOkuboxdTheme();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWide = width >= WIDE_BREAKPOINT;
  const { logs, stats, profileName, blogPosts } = useLibrary();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    getWelcomeMessage(profileName),
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [keyDraft, setKeyDraft] = useState('');
  const [showKeyDrawer, setShowKeyDrawer] = useState(false);

  const hasLiveLlm = Boolean(resolveGeminiKey(apiKey));

  useEffect(() => {
    let active = true;
    void loadGeminiApiKey().then((saved) => {
      if (!active) return;
      setApiKey(saved);
      setKeyDraft(saved);
    });
    return () => {
      active = false;
    };
  }, []);

  const [panelAnim] = useState(() => new Animated.Value(0));
  const [fabScale] = useState(() => new Animated.Value(1));
  const [fabBob] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(fabBob, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(fabBob, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [fabBob]);

  useEffect(() => {
    if (!isOpen) return;
    Animated.spring(panelAnim, {
      toValue: 1,
      friction: 7,
      tension: 105,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [isOpen, panelAnim]);

  const toggleOpen = () => {
    if (isOpen) {
      setIsOpen(false);
      panelAnim.setValue(0);
    } else {
      panelAnim.setValue(0);
      setIsOpen(true);
    }
  };

  const handleSaveKey = async () => {
    const clean = keyDraft.trim();
    await saveGeminiApiKey(clean);
    setApiKey(clean);
    setShowKeyDrawer(false);
  };

  const handleResetChat = () => {
    setMessages([getWelcomeMessage(profileName)]);
    setInput('');
  };

  const handleSend = async (rawText?: string) => {
    const clean = (rawText ?? input).trim();
    if (!clean || isThinking) return;

    const userMsg: AssistantMessage = {
      id: nextMsgId('user'),
      role: 'user',
      text: clean,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsThinking(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 40);

    try {
      const reply = await generateAssistantReply(clean, nextHistory, {
        profileName,
        logs,
        stats,
        blogPosts,
        apiKey,
      });
      setMessages((prev) => [...prev, reply]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('err'),
          role: 'assistant',
          text: 'Tüh, mürekkep hokkam devrildi… Birazdan tekrar fısılda bakalım.',
        },
      ]);
    } finally {
      setIsThinking(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    }
  };

  const openBook = (book: Book) => {
    cacheBooks([book]);
    setIsOpen(false);
    panelAnim.setValue(0);
    router.push({ pathname: '/book/[id]', params: { id: book.id } });
  };

  const navigateAction = (href: Href) => {
    setIsOpen(false);
    panelAnim.setValue(0);
    router.push(href);
  };

  const animateFab = (toValue: number) => {
    Animated.spring(fabScale, {
      toValue,
      friction: 6,
      tension: 160,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const bottomOffset = isWide ? 22 : Math.max(insets.bottom, 10) + 74;
  const panelWidth = isWide ? 376 : Math.min(376, width - 24);
  const panelHeight = Math.min(520, Math.max(370, height - bottomOffset - 116));

  const panelTranslateY = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });
  const panelScale = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });
  const bobY = fabBob.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });
  const bobRotate = fabBob.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['-2.5deg', '2.5deg', '-2.5deg'],
  });

  return (
    <>
      {/* Enchanted twilight veil when stepping into Whimsi's haunted fairy chamber */}
      {isOpen ? (
        <Animated.View style={[styles.veil, { opacity: panelAnim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={toggleOpen} />
        </Animated.View>
      ) : null}

      <View
        pointerEvents="box-none"
        style={[styles.overlay, { right: isWide ? 22 : 12, bottom: bottomOffset }]}>
        {isOpen ? (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <Animated.View
              style={[
                styles.panel,
                {
                  width: panelWidth,
                  height: panelHeight,
                  opacity: panelAnim,
                  transform: [{ translateY: panelTranslateY }, { scale: panelScale }],
                },
              ]}>
              {/* Enchanted dark moss & twilight parchment gradient background */}
              <LinearGradient
                colors={['#1E1B16', '#25211A', '#22171A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {/* Floating glowing fairy-dust motes */}
              {FAIRY_MOTES.map((m) => (
                <FairyMote key={m.id} {...m} />
              ))}

              {/* Enchanted Header */}
              <View style={styles.panelHeader}>
                <View style={styles.headerElfBadge}>
                  <OkumeowCatSprite size={36} />
                </View>
                <View style={styles.headerText}>
                  <View style={styles.headerTitleRow}>
                    <Text style={styles.headerTitle}>Meyav</Text>
                    <Text style={styles.headerSpark}>✦</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => setShowKeyDrawer((v) => !v)}
                  hitSlop={8}
                  accessibilityLabel="Yapay Zeka API Ayarı"
                  style={styles.headerIconBtn}>
                  <Ionicons
                    name={hasLiveLlm ? 'sparkles' : 'key-outline'}
                    size={17}
                    color={hasLiveLlm ? '#9FD39F' : '#E5C07B'}
                  />
                </Pressable>
                <Pressable
                  onPress={handleResetChat}
                  hitSlop={8}
                  accessibilityLabel="Sohbeti temizle"
                  style={styles.headerIconBtn}>
                  <Ionicons name="refresh-outline" size={18} color="#C8BEA9" />
                </Pressable>
                <Pressable
                  onPress={toggleOpen}
                  hitSlop={8}
                  accessibilityLabel="Kapat"
                  style={styles.headerIconBtn}>
                  <Ionicons name="close" size={20} color="#C8BEA9" />
                </Pressable>
              </View>

              {/* Inline Gemini LLM API key drawer */}
              {showKeyDrawer ? (
                <View style={styles.keyDrawer}>
                  <View style={styles.keyDrawerTop}>
                    <Text style={styles.keyDrawerTitle}>
                      {hasLiveLlm ? '✦ Gemini 2.5 Flash Aktif' : 'Gerçek Yapay Zeka Bağla (Gemini)'}
                    </Text>
                    <Text style={styles.keyDrawerSub}>
                      aistudio.google.com/apikey adresinden ücretsiz Gemini anahtarı alıp buraya
                      yapıştırırsan Meyav her konuda gerçek LLM olarak yanıt verir.
                    </Text>
                  </View>
                  <View style={styles.keyDrawerRow}>
                    <TextInput
                      value={keyDraft}
                      onChangeText={setKeyDraft}
                      placeholder="AIza..."
                      placeholderTextColor="#8B8172"
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.keyInput}
                    />
                    <Pressable
                      onPress={() => void handleSaveKey()}
                      style={[styles.keySaveBtn, { backgroundColor: colors.accent }]}>
                      <Text style={[styles.keySaveText, { color: colors.onAccent }]}>Kaydet</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {/* Messages */}
              <ScrollView
                ref={scrollRef}
                style={styles.messagesScroll}
                contentContainerStyle={styles.messagesContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled">
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <View
                      key={msg.id}
                      style={[styles.msgBlock, isUser ? styles.msgUserBlock : styles.msgBotBlock]}>
                      <View
                        style={[
                          styles.bubble,
                          isUser
                            ? { backgroundColor: colors.accent }
                            : styles.botBubble,
                        ]}>
                        <Text
                          style={[
                            styles.bubbleText,
                            { color: isUser ? colors.onAccent : '#F4ECE0' },
                          ]}>
                          {msg.text}
                        </Text>
                      </View>

                      {msg.books && msg.books.length > 0 ? (
                        <View style={styles.bookList}>
                          {msg.books.map((book) => (
                            <Pressable
                              key={book.id}
                              onPress={() => openBook(book)}
                              style={({ pressed }) => [
                                styles.miniBookCard,
                                pressed && { opacity: 0.78 },
                              ]}>
                              <BookCover
                                uri={book.coverUrl}
                                title={formatBookTitle(book.title, book.language)}
                                author={book.authors[0]}
                                width={36}
                                height={54}
                                borderRadius={4}
                              />
                              <View style={styles.miniBookInfo}>
                                <Text numberOfLines={2} style={styles.miniBookTitle}>
                                  {formatBookTitle(book.title, book.language)}
                                </Text>
                                <Text numberOfLines={1} style={styles.miniBookAuthor}>
                                  {book.authors[0]}
                                </Text>
                              </View>
                              <Ionicons name="chevron-forward" size={16} color="#C9A86A" />
                            </Pressable>
                          ))}
                        </View>
                      ) : null}

                      {msg.actions && msg.actions.length > 0 ? (
                        <View style={styles.actionRow}>
                          {msg.actions.map((act) => (
                            <Pressable
                              key={act.label}
                              onPress={() => navigateAction(act.href)}
                              style={({ pressed }) => [
                                styles.actionPill,
                                pressed && { opacity: 0.75 },
                              ]}>
                              <Text style={styles.actionPillText}>{act.label}</Text>
                            </Pressable>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })}

                {isThinking ? (
                  <View style={styles.thinkingRow}>
                    <ActivityIndicator size="small" color="#E5C07B" />
                    <Text style={styles.thinkingText}>Raflara göz gezdiriyorum…</Text>
                  </View>
                ) : null}

                {/* Optional starter prompts only before the user begins chatting */}
                {messages.length === 1 ? (
                  <View style={styles.promptsWrap}>
                    {QUICK_PROMPTS.map((q) => (
                      <Pressable
                        key={q}
                        onPress={() => void handleSend(q)}
                        style={({ pressed }) => [
                          styles.promptChip,
                          pressed && { opacity: 0.75 },
                        ]}>
                        <Text style={styles.promptChipText}>✧ {q}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </ScrollView>

              {/* Enchanted Input bar */}
              <View style={styles.inputBar}>
                <TextInput
                  value={input}
                  onChangeText={setInput}
                  onSubmitEditing={() => void handleSend()}
                  placeholder="Meyav’a herhangi bir şey sor ya da sohbet et…"
                  placeholderTextColor="#9A9080"
                  returnKeyType="send"
                  style={styles.input}
                />
                <Pressable
                  onPress={() => void handleSend()}
                  disabled={!input.trim() || isThinking}
                  accessibilityLabel="Gönder"
                  style={[
                    styles.sendBtn,
                    {
                      backgroundColor:
                        input.trim() && !isThinking ? colors.accent : 'rgba(247, 243, 234, 0.12)',
                    },
                  ]}>
                  <Ionicons
                    name="arrow-up"
                    size={18}
                    color={input.trim() && !isThinking ? colors.onAccent : '#9A9080'}
                  />
                </Pressable>
              </View>
            </Animated.View>
          </KeyboardAvoidingView>
        ) : null}

        {/* Floating bottom-right animated Okumeow cat launcher (no extra frame) */}
        <Animated.View style={{ transform: [{ translateY: bobY }, { rotate: bobRotate }, { scale: fabScale }] }}>
          <Pressable
            onPress={toggleOpen}
            onHoverIn={() => animateFab(1.08)}
            onHoverOut={() => animateFab(1)}
            onPressIn={() => animateFab(0.94)}
            onPressOut={() => animateFab(1)}
            accessibilityLabel={isOpen ? 'Sohbeti kapat' : 'Meyav ile konuş'}
            style={styles.fabWrap}>
            {isOpen ? (
              <View style={[styles.closeFab, !isWide && styles.closeFabMobile, { backgroundColor: colors.accent }]}>
                <Ionicons name="close" size={isWide ? 24 : 20} color={colors.onAccent} />
              </View>
            ) : (
              <View style={[styles.elfLauncher, !isWide && styles.elfLauncherMobile]}>
                <OkumeowCatSprite size={isWide ? 62 : 44} />
                <Text style={[styles.fabGlowStar, !isWide && styles.fabGlowStarMobile]}>✦</Text>
              </View>
            )}
          </Pressable>
        </Animated.View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  veil: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(20, 16, 14, 0.45)',
    zIndex: 45,
  },
  overlay: {
    position: 'absolute',
    zIndex: 50,
    alignItems: 'flex-end',
    gap: 10,
  },
  elfLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  fabWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  elfLauncher: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    filter: 'drop-shadow(0px 5px 8px rgba(32, 20, 14, 0.24))',
  },
  elfLauncherMobile: {
    width: 48,
    height: 48,
  },
  fabGlowStar: {
    position: 'absolute',
    top: 1,
    right: 3,
    fontSize: 12,
    color: '#D49B2A',
  },
  fabGlowStarMobile: {
    top: 0,
    right: 1,
    fontSize: 10,
  },
  closeFab: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#C9A86A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  closeFabMobile: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },

  panel: {
    borderRadius: 0,
    borderWidth: 1.5,
    borderColor: 'rgba(201, 168, 106, 0.55)',
    overflow: 'hidden',
    shadowColor: '#120C0A',
    shadowOpacity: 0.48,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  mote: {
    position: 'absolute',
    color: '#F0D395',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 168, 106, 0.25)',
    backgroundColor: 'rgba(18, 14, 12, 0.35)',
  },
  headerElfBadge: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontFamily: 'EagleLake_400Regular',
    fontSize: 18,
    color: '#F0D395',
    letterSpacing: 0.4,
  },
  headerSpark: {
    fontSize: 12,
    color: '#E5C07B',
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '500',
    color: '#B8AE9A',
  },
  headerIconBtn: {
    padding: 4,
  },
  keyDrawer: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 168, 106, 0.25)',
    backgroundColor: 'rgba(14, 11, 9, 0.65)',
  },
  keyDrawerTop: {
    gap: 3,
  },
  keyDrawerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F0D395',
  },
  keyDrawerSub: {
    fontSize: 11,
    lineHeight: 15,
    color: '#B8AE9A',
  },
  keyDrawerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  keyInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 106, 0.35)',
    backgroundColor: 'rgba(247, 243, 234, 0.08)',
    color: '#F7F3EA',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
  },
  keySaveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  keySaveText: {
    fontSize: 12,
    fontWeight: '700',
  },

  messagesScroll: {
    flex: 1,
  },
  messagesContent: {
    padding: 13,
    gap: 11,
  },
  msgBlock: {
    gap: 6,
    maxWidth: '90%',
  },
  msgUserBlock: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  msgBotBlock: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 14,
  },
  botBubble: {
    backgroundColor: 'rgba(247, 243, 234, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 106, 0.3)',
  },
  bubbleText: {
    fontSize: 13.5,
    lineHeight: 20,
  },

  bookList: {
    width: '100%',
    gap: 6,
  },
  miniBookCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 7,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 106, 0.35)',
    backgroundColor: 'rgba(247, 243, 234, 0.09)',
    minWidth: 235,
  },
  miniBookInfo: {
    flex: 1,
    gap: 2,
  },
  miniBookTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#F7F3EA',
  },
  miniBookAuthor: {
    fontSize: 11,
    color: '#B8AE9A',
  },

  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  actionPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(138, 148, 108, 0.7)',
    backgroundColor: 'rgba(88, 99, 66, 0.3)',
  },
  actionPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#DCE2C8',
  },

  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 106, 0.28)',
    backgroundColor: 'rgba(247, 243, 234, 0.07)',
  },
  thinkingText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#C8BEA9',
  },

  promptsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  promptChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 106, 0.35)',
    backgroundColor: 'rgba(247, 243, 234, 0.06)',
  },
  promptChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E5D5B5',
  },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(201, 168, 106, 0.25)',
    backgroundColor: 'rgba(18, 14, 12, 0.45)',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 106, 0.32)',
    backgroundColor: 'rgba(247, 243, 234, 0.08)',
    color: '#F7F3EA',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
