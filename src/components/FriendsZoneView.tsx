import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Send,
  Flag,
  ShieldCheck,
  Sparkles,
  Compass,
  Smile,
  AlertTriangle,
  Info,
  MessageSquare,
  Cat,
} from 'lucide-react';
import {
  collection,
  query,
  where,
  limit,
  onSnapshot,
  setDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { realtimeDb, isOfflineFirestoreError } from '../lib/firebase';
import type { UserProfile } from '../lib/firestoreService';
import {
  AFRIN_BOT_AVATAR,
  AFRIN_BOT_HANDLE,
  AFRIN_BOT_UID,
  buildOfflineAfrinReply,
  filterRealFriendsMessages,
  generateAnonymousHandle,
  isLegacySeedDemoMessage,
  moderateFriendsMessage,
  parseAfrinCommand,
  pickAnonymousAvatar,
  type FriendsChannelId,
  type FriendsChatMessage,
} from '../lib/friendsZoneUtils';

export {
  generateAnonymousHandle,
  pickAnonymousAvatar,
  moderateFriendsMessage,
  type FriendsChannelId,
  type FriendsChatMessage,
};

const CHANNELS: Array<{ id: FriendsChannelId; label: string; desc: string }> = [
  { id: 'all', label: 'All Learners', desc: 'Open A1–C2 doubts, daily wins & /afrin' },
  { id: 'a1_a2', label: 'A1–A2 Basics', desc: 'Alphabet, articles, Akkusativ & daily basics' },
  { id: 'b1_c2', label: 'B1–C2 Advanced', desc: 'Goethe/telc essays, Nebensätze & idioms' },
];

const STARTER_PROMPTS = [
  '/afrin Explain Akkusativ vs Dativ simply',
  '/afrin How do I know der, die, or das?',
  'Hallo! Wie sagt man "Excuse me" auf Deutsch?',
  'Good luck for Goethe B1 tomorrow!',
];

const UMLAUTS = ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß'];

interface FriendsZoneViewProps {
  profile: UserProfile;
  canUseCloudFirestore: boolean;
  onOpenAiStudyAssistant?: () => void;
}

export function FriendsZoneView({
  profile,
  canUseCloudFirestore,
  onOpenAiStudyAssistant,
}: FriendsZoneViewProps) {
  const [activeChannel, setActiveChannel] = useState<FriendsChannelId>('all');
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<FriendsChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('deutschmate_friends_messages');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const cleaned = filterRealFriendsMessages(
            parsed as Array<FriendsChatMessage & { isSeedDemo?: boolean }>,
          );
          if (cleaned.length !== parsed.length) {
            localStorage.setItem('deutschmate_friends_messages', JSON.stringify(cleaned));
          }
          return cleaned;
        }
      }
    } catch {
      // fallback
    }
    return [];
  });

  const [reportingMsg, setReportingMsg] = useState<FriendsChatMessage | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [afrinTyping, setAfrinTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const myHandle = useMemo(() => generateAnonymousHandle(profile.uid), [profile.uid]);
  const myAvatar = useMemo(() => pickAnonymousAvatar(profile.uid), [profile.uid]);

  const cleanLevel = useMemo(() => {
    const raw = (profile.level || 'A1').split(/[\s·.]+/)[0].trim().toUpperCase();
    return ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(raw) ? raw : 'A1';
  }, [profile.level]);

  // Firestore real-time stream when verified member is online
  useEffect(() => {
    if (!canUseCloudFirestore || !profile.uid) return;

    const msgsCol = collection(realtimeDb, 'friends_zone_messages');
    const q = query(
      msgsCol,
      where('channelId', '==', activeChannel),
      limit(50),
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const fetched: FriendsChatMessage[] = [];
        snap.forEach((d) => {
          const data = d.data();
          if (isLegacySeedDemoMessage({ id: d.id, isSeedDemo: Boolean(data.isSeedDemo) })) {
            return;
          }
          const authorUid = String(data.authorUid || 'anon');
          const rawHandle = String(data.anonymousHandle || '');
          const safeHandle = /^GermanLearner_[0-9]{3,4}$/.test(rawHandle)
            ? rawHandle
            : generateAnonymousHandle(authorUid);
          fetched.push({
            id: d.id,
            authorUid,
            anonymousHandle: safeHandle,
            avatarId: String(data.avatarId || 'owl'),
            cefrLevel: String(data.cefrLevel || 'A1'),
            channelId: (data.channelId as FriendsChannelId) || 'all',
            messageText: String(data.messageText || ''),
            reportCount: Number(data.reportCount || 0),
            reportedByUids: Array.isArray(data.reportedByUids)
              ? data.reportedByUids.map(String)
              : [],
            createdAtMs:
              typeof data.createdAt?.toMillis === 'function'
                ? data.createdAt.toMillis()
                : Date.now(),
          });
        });

        setMessages((prev) => {
          const cleanPrev = filterRealFriendsMessages(
            prev as Array<FriendsChatMessage & { isSeedDemo?: boolean }>,
          );
          const otherChannels = cleanPrev.filter((m) => m.channelId !== activeChannel);
          const localOnlyForChannel = cleanPrev.filter(
            (m) =>
              m.channelId === activeChannel &&
              (m.id.startsWith('fz_local_') || m.id.startsWith('fz_afrin_')) &&
              !fetched.some((f) => f.id === m.id),
          );
          const mergedChannel = [...localOnlyForChannel];
          for (const f of fetched) {
            if (!mergedChannel.some((c) => c.id === f.id)) {
              mergedChannel.push(f);
            }
          }
          mergedChannel.sort((a, b) => a.createdAtMs - b.createdAtMs);
          return [...otherChannels, ...mergedChannel];
        });
      },
      (err) => {
        if (!isOfflineFirestoreError(err)) {
          console.warn('Friends zone stream fallback notice:', err.message);
        }
      },
    );

    return () => unsubscribe();
  }, [canUseCloudFirestore, profile.uid, activeChannel]);

  // Scroll to bottom on new messages in current channel
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeChannel, afrinTyping]);

  const filteredMessages = useMemo(() => {
    return filterRealFriendsMessages(
      messages as Array<FriendsChatMessage & { isSeedDemo?: boolean }>,
    )
      .filter((m) => m.channelId === activeChannel)
      .filter((m) => m.reportCount < 5)
      .filter((m) => !m.reportedByUids.includes(profile.uid))
      .slice()
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  }, [messages, activeChannel, profile.uid]);

  const persistLocalMessages = (nextList: FriendsChatMessage[]) => {
    try {
      localStorage.setItem(
        'deutschmate_friends_messages',
        JSON.stringify(filterRealFriendsMessages(nextList).slice(-80)),
      );
    } catch {
      // ignore
    }
  };

  const askAfrinBotAndPost = async (prompt: string, targetChannel: FriendsChannelId) => {
    setAfrinTyping(true);
    let replyText = '';
    try {
      const res = await fetch('/api/friends/afrin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          channelId: targetChannel,
          cefrLevel: cleanLevel,
          nativeLanguageCode: profile.nativeLanguageCode || 'en',
          nativeLanguageName: profile.nativeLanguageName || 'English',
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { reply?: string };
        replyText = String(data.reply || '').trim();
      }
    } catch (err) {
      console.warn('Afrin backend call failed, using offline cat bot reply:', err);
    }

    if (!replyText) {
      replyText = buildOfflineAfrinReply(prompt, cleanLevel);
    }

    const botRand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    const botMsg: FriendsChatMessage = {
      id: `fz_afrin_${Date.now()}_${botRand}`,
      authorUid: AFRIN_BOT_UID,
      anonymousHandle: AFRIN_BOT_HANDLE,
      avatarId: AFRIN_BOT_AVATAR,
      cefrLevel: 'CAT BOT',
      channelId: targetChannel,
      messageText: replyText,
      reportCount: 0,
      reportedByUids: [],
      createdAtMs: Date.now(),
      isBot: true,
    };

    setMessages((prev) => {
      const next = [...prev, botMsg];
      persistLocalMessages(next);
      return next;
    });
    setAfrinTyping(false);
  };

  const handleSendMessage = async (customText?: string) => {
    const raw = customText ?? inputText;
    if (!raw.trim() || sending) return;

    const mod = moderateFriendsMessage(raw);
    if (!mod.allowed) {
      setNotice(mod.blockedReason || 'Cannot send message.');
      setTimeout(() => setNotice(null), 4000);
      return;
    }

    setSending(true);
    setNotice(null);

    const safeRand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    const docId = `fz_${Date.now()}_${safeRand}`;
    const targetChannel = activeChannel;

    const newMsg: FriendsChatMessage = {
      id: canUseCloudFirestore ? docId : `fz_local_${Date.now()}_${safeRand}`,
      authorUid: profile.uid,
      anonymousHandle: myHandle,
      avatarId: myAvatar,
      cefrLevel: cleanLevel,
      channelId: targetChannel,
      messageText: mod.sanitizedText,
      reportCount: 0,
      reportedByUids: [],
      createdAtMs: Date.now(),
    };

    setMessages((prev) => {
      const next = [...prev, newMsg];
      persistLocalMessages(next);
      return next;
    });

    if (!customText) {
      setInputText('');
    }

    if (mod.hadPiiRedacted) {
      setNotice('Notice: Contact info was automatically redacted for member privacy.');
      setTimeout(() => setNotice(null), 4000);
    }

    if (canUseCloudFirestore && profile.uid) {
      try {
        await setDoc(doc(realtimeDb, 'friends_zone_messages', docId), {
          id: docId,
          authorUid: profile.uid,
          anonymousHandle: myHandle,
          avatarId: myAvatar,
          cefrLevel: cleanLevel,
          channelId: targetChannel,
          messageText: mod.sanitizedText,
          reportCount: 0,
          reportedByUids: [],
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Friends Zone cloud sync notice:', err);
      }
    }

    setSending(false);

    const afrinCmd = parseAfrinCommand(mod.sanitizedText);
    if (afrinCmd.isAfrinCommand) {
      void askAfrinBotAndPost(afrinCmd.prompt, targetChannel);
    }
  };

  const handleConfirmReport = async () => {
    if (!reportingMsg) return;
    const msgId = reportingMsg.id;

    setMessages((prev) => {
      const next = prev.map((m) => {
        if (m.id === msgId) {
          return {
            ...m,
            reportCount: m.reportCount + 1,
            reportedByUids: [...m.reportedByUids, profile.uid],
          };
        }
        return m;
      });
      persistLocalMessages(next);
      return next;
    });

    if (
      canUseCloudFirestore &&
      profile.uid &&
      !msgId.startsWith('fz_local_') &&
      !msgId.startsWith('fz_afrin_')
    ) {
      try {
        const docRef = doc(realtimeDb, 'friends_zone_messages', msgId);
        await updateDoc(docRef, {
          reportCount: reportingMsg.reportCount + 1,
          reportedByUids: [...reportingMsg.reportedByUids, profile.uid],
        });
      } catch (err) {
        console.warn('Could not sync report to Firestore:', err);
      }
    }

    setReportingMsg(null);
    setNotice('Message reported to moderators and hidden from your view.');
    setTimeout(() => setNotice(null), 4000);
  };

  const insertUmlaut = (char: string) => {
    setInputText((prev) => prev + char);
  };

  const getAvatarIcon = (avatarId: string) => {
    switch (avatarId) {
      case 'afrin':
        return <Cat className="w-4 h-4 text-[#2563EB] dark:text-[#7DD3FC]" />;
      case 'fox':
      case 'bear':
        return <Sparkles className="w-4 h-4 text-emerald-500" />;
      case 'compass':
        return <Compass className="w-4 h-4 text-sky-500" />;
      case 'cat':
        return <Smile className="w-4 h-4 text-amber-500" />;
      case 'eagle':
      case 'owl':
      default:
        return <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
    }
  };

  const getLevelBadgeClass = (lvl: string) => {
    switch (lvl) {
      case 'CAT BOT':
        return 'bg-[#2563EB]/15 text-[#1D4ED8] dark:text-[#7DD3FC] border-[#2563EB]/30';
      case 'A1':
      case 'A2':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
      case 'B1':
      case 'B2':
        return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
      case 'C1':
      case 'C2':
        return 'bg-[#7C3AED]/15 text-[#6D28D9] dark:text-[#C4B5FD] border-[#7C3AED]/30';
      default:
        return 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Privacy & Anonymous Profile Card */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 flex items-center justify-center shrink-0 border border-emerald-500/25">
              {getAvatarIcon(myAvatar)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-base text-[#1F1F1F] dark:text-white">
                  {myHandle}
                </span>
                <span
                  className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${getLevelBadgeClass(
                    cleanLevel,
                  )}`}
                >
                  {cleanLevel}
                </span>
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> Anonymous Mode
                </span>
                <span className="text-[10px] font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] bg-[#2563EB]/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Cat className="w-3 h-3" /> /afrin Bot Ready
                </span>
              </div>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6] mt-0.5">
                Your email, phone number, and real user ID are hidden. Type <code className="font-mono font-bold">/afrin</code> anytime to ask Afrin the cat bot!
              </p>
            </div>
          </div>

          {onOpenAiStudyAssistant && (
            <button
              type="button"
              onClick={onOpenAiStudyAssistant}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full brand-gradient-soft hover:opacity-90 text-[#1D4ED8] dark:text-[#7DD3FC] text-xs font-bold transition-opacity border border-[#2563EB]/25 self-start sm:self-center shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC]" />
              Ask AI Study Assistant
            </button>
          )}
        </div>
      </div>

      {/* Channel Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CHANNELS.map((ch) => {
          const active = activeChannel === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveChannel(ch.id)}
              className={`flex-1 min-w-[140px] min-h-[56px] p-3 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-white dark:bg-[#1E1F20] border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-xs'
                  : 'bg-white/60 dark:bg-[#1E1F20]/60 border-slate-200 dark:border-[#39393A] hover:bg-white dark:hover:bg-[#1E1F20]'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-xs font-extrabold ${
                    active
                      ? 'text-[#1D4ED8] dark:text-[#7DD3FC]'
                      : 'text-[#1F1F1F] dark:text-white'
                  }`}
                >
                  {ch.label}
                </span>
                {active && <span className="w-2 h-2 rounded-full bg-[#2563EB] dark:bg-[#38BDF8]" />}
              </div>
              <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] line-clamp-1">
                {ch.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Notice Banner */}
      {notice && (
        <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Chat Messages Container */}
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl shadow-xs flex flex-col h-[min(56dvh,460px)] sm:h-[460px]">
        {/* Messages list */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5">
          {filteredMessages.length === 0 && !afrinTyping ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[#5F6368] dark:text-[#9AA0A6]">
              <div className="w-12 h-12 rounded-2xl brand-gradient-soft border border-[#2563EB]/25 flex items-center justify-center mb-3">
                <Cat className="w-6 h-6 text-[#2563EB] dark:text-[#7DD3FC]" />
              </div>
              <p className="font-bold text-sm text-[#1F1F1F] dark:text-white">
                No messages in this channel yet
              </p>
              <p className="text-xs mt-1 max-w-sm">
                Say hallo to fellow students or start a message with{' '}
                <code className="font-mono font-bold text-[#1D4ED8] dark:text-[#7DD3FC]">
                  /afrin
                </code>{' '}
                to get instant German help from Afrin the study cat!
              </p>
            </div>
          ) : (
            filteredMessages.map((msg) => {
              const isBot = msg.isBot || msg.authorUid === AFRIN_BOT_UID;
              const isMine = !isBot && (msg.authorUid === profile.uid || msg.anonymousHandle === myHandle);
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 mb-1 px-1">
                    {!isMine && (
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          isBot
                            ? 'brand-gradient-soft border border-[#2563EB]/30'
                            : 'bg-slate-100 dark:bg-[#282A2C]'
                        }`}
                      >
                        {getAvatarIcon(msg.avatarId)}
                      </span>
                    )}
                    <span className="text-[11px] font-bold text-[#1F1F1F] dark:text-white">
                      {isMine ? 'You' : msg.anonymousHandle}
                    </span>
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded border ${getLevelBadgeClass(
                        msg.cefrLevel,
                      )}`}
                    >
                      {msg.cefrLevel}
                    </span>
                    <span className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6]">
                      {new Date(msg.createdAtMs).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {!isMine && !isBot && (
                      <button
                        type="button"
                        onClick={() => setReportingMsg(msg)}
                        title="Report message"
                        aria-label={`Report message from ${msg.anonymousHandle}`}
                        className="text-slate-400 hover:text-red-500 transition-colors p-0.5 rounded"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      isMine
                        ? 'brand-gradient text-white rounded-tr-xs shadow-xs'
                        : isBot
                          ? 'brand-gradient-soft text-[#1F1F1F] dark:text-[#E3E3E3] rounded-tl-xs border border-[#2563EB]/30 shadow-xs'
                          : 'bg-slate-100 dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] rounded-tl-xs border border-slate-200/60 dark:border-white/5'
                    }`}
                  >
                    {msg.messageText}
                  </div>
                </div>
              );
            })
          )}

          {afrinTyping && (
            <div className="flex items-center gap-2 text-xs text-[#1D4ED8] dark:text-[#7DD3FC] px-1">
              <span className="w-6 h-6 rounded-full brand-gradient-soft border border-[#2563EB]/30 flex items-center justify-center">
                <Cat className="w-3.5 h-3.5 animate-pulse" />
              </span>
              <span className="font-semibold">Afrin is thinking... 🐾</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick starter chips */}
        <div className="px-3 pt-2 pb-1 border-t border-slate-100 dark:border-[#39393A] flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-[10px] font-bold text-[#5F6368] dark:text-[#9AA0A6] shrink-0 pl-1">
            Try:
          </span>
          {STARTER_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => void handleSendMessage(prompt)}
              className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#7DD3FC] bg-[#2563EB]/10 hover:bg-[#2563EB]/20 px-2.5 py-1.5 rounded-full whitespace-nowrap transition-colors shrink-0"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Umlaut quick keys & input composer */}
        <div className="p-3 bg-slate-50 dark:bg-[#161718] border-t border-slate-200 dark:border-[#39393A] rounded-b-2xl space-y-2">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            <span className="text-[10px] font-bold text-[#5F6368] dark:text-[#9AA0A6] mr-1 shrink-0">
              German keys:
            </span>
            {UMLAUTS.map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => insertUmlaut(u)}
                className="min-w-[30px] h-7 rounded-md bg-white dark:bg-[#282A2C] border border-slate-200 dark:border-[#39393A] text-xs font-bold text-[#1F1F1F] dark:text-white hover:bg-slate-100 dark:hover:bg-[#333537] transition-colors shrink-0"
              >
                {u}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Chat anonymously or type /afrin <question> for Afrin the cat bot..."
              maxLength={500}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#1E1F20] text-xs sm:text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || sending}
              aria-label="Send message"
              className="w-11 h-11 rounded-full brand-gradient hover:opacity-95 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-opacity shadow-xs"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Report Modal */}
      {reportingMsg && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <div className="w-10 h-10 rounded-2xl bg-red-500/15 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-[#1F1F1F] dark:text-white">
                  Report Message
                </h3>
                <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  Community moderation & safety
                </p>
              </div>
            </div>

            <p className="text-xs text-[#5F6368] dark:text-[#C4C7C5]">
              Report message from{' '}
              <strong className="text-[#1F1F1F] dark:text-white">
                {reportingMsg.anonymousHandle}
              </strong>{' '}
              for spam, offensive language, or unsolicited contact sharing?
            </p>

            <div className="p-3 rounded-xl bg-slate-100 dark:bg-[#131314] text-xs italic text-[#5F6368] dark:text-[#9AA0A6] border border-slate-200 dark:border-[#39393A]">
              "{reportingMsg.messageText}"
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReportingMsg(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-[#5F6368] dark:text-[#9AA0A6] hover:bg-slate-100 dark:hover:bg-[#282A2C]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmReport()}
                className="px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition-colors"
              >
                Report & Hide
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
