import { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  Volume2,
  Bot,
  User,
  Lightbulb,
} from 'lucide-react';
import type { UserProfile } from '../lib/firestoreService';

export type TutorLanguageMode = 'english' | 'german' | 'malayalam' | 'native';

export interface DoubtMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  germanExample?: string;
  quickTip?: string;
  engineLabel?: string;
  languageLabel?: string;
  timestampMs: number;
}

const DEFAULT_QUICK_PROMPTS = [
  'Explain Akkusativ vs Dativ with 2 everyday examples',
  'How can I guess der, die, or das easily?',
  'Explain German word order with "weil" and "dass"',
  'When do I use "haben" vs "sein" in Perfekt tense?',
  'മലയാളത്തിൽ Dativ ലളിതമായി വിശദീകരിക്കാമോ?',
];

const UMLAUTS = ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß'];

interface AiStudyAssistantChatbotModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  initialTopicContext?: string;
}

export function AiStudyAssistantChatbotModal({
  isOpen,
  onClose,
  profile,
  initialTopicContext,
}: AiStudyAssistantChatbotModalProps) {
  const [messages, setMessages] = useState<DoubtMessage[]>(() => [
    {
      id: 'welcome_doubt',
      role: 'assistant',
      text: `Hallo ${
        profile.name || 'there'
      }! I am your AI Study Assistant.${
        initialTopicContext ? ` Focused on: ${initialTopicContext}.` : ''
      } Ask me any German grammar doubt, sentence check, or vocabulary question in English, German, or മലയാളം (Malayalam)!`,
      germanExample: 'Ich helfe dir gerne beim Deutschlernen! (I am happy to help you learn German!)',
      quickTip: 'Tap any prompt chip below or type your question in German, English, or Malayalam.',
      engineLabel: 'DeutschMate AI Assistant',
      languageLabel: 'English',
      timestampMs: Date.now(),
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [languageMode, setLanguageMode] = useState<TutorLanguageMode>('english');
  const [isLoading, setIsLoading] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.removeItem('dm_openai_api_key');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  if (!isOpen) return null;

  const speakGerman = (text: string, msgId: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const clean = text.split('(')[0].split('[')[0].trim();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = 'de-DE';
    utterance.rate = 0.9;
    setSpeakingMsgId(msgId);
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    window.speechSynthesis.speak(utterance);
  };

  const getLanguageMeta = () => {
    switch (languageMode) {
      case 'german':
        return {
          code: 'de',
          name: 'German',
          instruction: 'simple, learner-friendly German (Deutsch) appropriate for their level',
        };
      case 'malayalam':
        return {
          code: 'ml',
          name: 'Malayalam',
          instruction: 'simple Malayalam (മലയാളം script, with Manglish phonetic guides for German terms)',
        };
      case 'native':
        if (profile.nativeLanguageCode === 'ml') {
          return {
            code: 'ml',
            name: 'Malayalam',
            instruction: 'simple Malayalam (മലയാളം script, with Manglish phonetic guides)',
          };
        }
        return {
          code: profile.nativeLanguageCode || 'en',
          name: profile.nativeLanguageName || 'English',
          instruction: `simple, clear ${profile.nativeLanguageName || 'English'} (${profile.nativeLanguageCode || 'en'})`,
        };
      case 'english':
      default:
        return {
          code: 'en',
          name: 'English',
          instruction: 'clear, supportive English with German examples',
        };
    }
  };

  const generateOfflineReply = (query: string): {
    explanation: string;
    germanExample: string;
    quickTip: string;
  } => {
    const q = query.toLowerCase();

    if (q.includes('akkusativ') || q.includes('dativ') || q.includes('den') || q.includes('dem')) {
      if (languageMode === 'malayalam') {
        return {
          explanation:
            'Akkusativ എന്നാൽ Direct Object (ആരെ / എന്തിനെ - whom/what). Dativ എന്നാൽ Indirect Object (ആർക്ക് - to whom).\n• Akkusativ-ൽ masculine "der" എന്നത് "den" ആയി മാറും (മറ്റുള്ളവ മാറില്ല: die, das, die).\n• Dativ-ൽ "der" & "das" രണ്ടും "dem" ആയി മാറും, "die" എന്നത് "der" ആയി മാറും!',
          germanExample: 'Ich gebe dem Mann (Dativ) den Apfel (Akkusativ). [ഞാൻ ആ മനുഷ്യന് ആപ്പിൾ കൊടുക്കുന്നു.]',
          quickTip: 'ഓർക്കുക: Dativ = സ്വീകരിക്കുന്ന ആൾ (Receiver); Akkusativ = നൽകപ്പെടുന്ന വസ്തു (Target).',
        };
      }
      if (languageMode === 'german') {
        return {
          explanation:
            'Der Akkusativ beschreibt das direkte Objekt (Wen oder was?). Der Dativ beschreibt den Empfänger (Wem?).\n• Im Akkusativ wird "der" zu "den" (ein → einen).\n• Im Dativ werden "der" und "das" zu "dem", und "die" wird zu "der".',
          germanExample: 'Ich gebe dem Lehrer (Dativ) den Stift (Akkusativ).',
          quickTip: 'Merksatz: Mit "aus, bei, mit, nach, seit, von, zu" steht immer der Dativ!',
        };
      }
      return {
        explanation:
          'Akkusativ is the direct object (the thing being acted on), while Dativ is the indirect object (the receiver of the action).\n• In Akkusativ, ONLY masculine changes: der → den (ein → einen). Die, das, and plural stay unchanged.\n• In Dativ, masculine & neuter become "dem" (einem), feminine becomes "der" (einer), and plural becomes "den + n".',
        germanExample: 'Ich gebe dem Lehrer (Dativ) den Stift (Akkusativ). [I give the pen to the teacher.]',
        quickTip: 'Preposition rhyme: "aus, bei, mit, nach, seit, von, zu" ALWAYS take Dativ!',
      };
    }

    if (q.includes('der') || q.includes('die') || q.includes('das') || q.includes('gender') || q.includes('article')) {
      if (languageMode === 'malayalam') {
        return {
          explanation:
            'ജർമ്മൻ ഭാഷയിൽ 3 ലിംഗങ്ങൾ ഉണ്ട്: der (പുല്ലിംഗം), die (സ്ത്രീലിംഗം), das (നപുംസകലിംഗം).\n• Endings വെച്ച് എളുപ്പത്തിൽ കണ്ടെത്താം:\n  - die: -ung, -heit, -keit, -schaft, -tion, -tät\n  - der: -ling, -or, -ist, -ismus, ദിവസങ്ങൾ, മാസങ്ങൾ\n  - das: -chen, -lein, -ment, -um, -ma',
          germanExample: 'die Wohnung (-ung), der Sommer (season), das Mädchen (-chen).',
          quickTip: 'ഒരു പുതിയ വാക്ക് പഠിക്കുമ്പോൾ അതിന്റെ article (der/die/das) കൂടെ ചേർത്തുമാത്രം കാണാപാഠം പഠിക്കുക!',
        };
      }
      return {
        explanation:
          'German has 3 grammatical genders: der (masculine), die (feminine), and das (neuter).\n• High-probability noun endings:\n  - die (feminine): -ung (die Zeitung), -heit (die Freiheit), -keit, -schaft, -tion, -tät\n  - der (masculine): days/months (der Montag, der Mai), -or (der Motor), -ling, -ist\n  - das (neuter): diminutives (-chen, -lein), -ment (das Dokument), -um (das Zentrum)',
        germanExample: 'die Hoffnung (-ung), der Optimismus (-ismus), das Experiment (-ment).',
        quickTip: 'Always learn nouns with their article as a single word: not "Tisch", but "der Tisch"!',
      };
    }

    if (q.includes('weil') || q.includes('dass') || q.includes('word order') || q.includes('verb')) {
      if (languageMode === 'malayalam') {
        return {
          explanation:
            '"weil" (because), "dass" (that), "wenn" (if/when) എന്നിവ Nebensatz (subordinate clause) ഉണ്ടാക്കുന്നു. ഇതിൽ conjugated ക്രിയ (verb) വാക്യത്തിന്റെ ഏറ്റവും അവസാനം (end) പോകും!',
          germanExample: 'Ich lerne Deutsch, weil es mir Spaß macht. [എനിക്ക് ഇഷ്ടമുള്ളതുകൊണ്ട് ഞാൻ ജർമ്മൻ പഠിക്കുന്നു.]',
          quickTip: 'മെയിൻ ക്ലോസിൽ verb സ്ഥാനം 2-ൽ വരും, എന്നാൽ "weil/dass" വന്നാൽ verb ലാസ്റ്റിലേക്ക് പോകും!',
        };
      }
      return {
        explanation:
          'Subordinating conjunctions like "weil" (because), "dass" (that), "wenn" (if/when), and "obwohl" (although) kick the conjugated verb to the very end of the clause.',
        germanExample: 'Ich bleibe zu Hause, weil es heute stark regnet. [I stay home because it is raining heavily today.]',
        quickTip: 'Contrast with "denn" (because), which keeps standard Position 2 verb order!',
      };
    }

    if (q.includes('perfekt') || q.includes('haben') || q.includes('sein')) {
      if (languageMode === 'malayalam') {
        return {
          explanation:
            'സംസാരഭാഷയിൽ ഭൂതകാലം (past) പറയാൻ Perfekt ഉപയോഗിക്കുന്നു. haben അല്ലെങ്കിൽ sein + Partizip II (ge-...-t / ge-...-en).\n• ഒരു സ്ഥലത്തുനിന്ന് മറ്റൊരിടത്തേക്ക് നീങ്ങുകയോ (movement) അവസ്ഥ മാറുകയോ (change of state) ചെയ്താൽ "sein" ഉപയോഗിക്കും (gehen, fahren, aufwachen).\n• മറ്റെല്ലാ സാധാരണ ക്രിയകൾക്കും "haben" ഉപയോഗിക്കും!',
          germanExample: 'Ich habe einen Kaffee getrunken (haben). / Ich bin nach Berlin gefahren (sein).',
          quickTip: 'ഓർക്കുക: Movement A to B (fliegen, laufen, kommen) = sein!',
        };
      }
      return {
        explanation:
          'In spoken German, past events use the Perfekt tense: auxiliary verb (haben or sein in position 2) + past participle (Partizip II at the end).\n• Use "sein" for verbs of movement from A to B (gehen, fahren, fliegen) or change of state (aufwachen, sterben), plus "sein" and "bleiben".\n• Use "haben" for transitive verbs (taking an Akkusativ object) and most stationary actions.',
        germanExample: 'Ich habe ein Buch gelesen (haben). / Wir sind nach München gefahren (sein).',
        quickTip: 'Rule of thumb: Movement from point A to point B or change of state = use sein!',
      };
    }

    return {
      explanation:
        languageMode === 'malayalam'
          ? 'നിങ്ങളുടെ സംശയത്തിന് നന്ദി! ജർമ്മൻ ഭാഷയിലെ പ്രധാന വ്യാകരണ നിയമങ്ങൾ ലളിതമായി മനസ്സിലാക്കാം. കൂടുതൽ വിശദീകരണങ്ങൾക്കായി Akkusativ, Dativ, der/die/das അല്ലെങ്കിൽ വാക്യഘടന എന്നിവ ചോദിക്കാവുന്നതാണ്.'
          : languageMode === 'german'
            ? 'Danke für deine Frage! Im Deutschen steht das konjugierte Verb im Hauptsatz immer auf Position 2. Frag mich gern zu Fällen, Artikeln oder Satzbau!'
            : 'Great question regarding German! In German, sentence clarity depends on placing the conjugated verb in Position 2 (main clause) and matching articles (der/die/das) to the grammatical case.',
      germanExample: 'Übung macht den Meister! (Practice makes perfect!)',
      quickTip: 'Ask specific questions about cases, articles, or word order for detailed breakdowns!',
    };
  };

  const handleSendMessage = async (textToSend?: string) => {
    const raw = (textToSend ?? inputText).trim();
    if (!raw || isLoading) return;

    if (!textToSend) {
      setInputText('');
    }

    const userMsg: DoubtMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text: raw,
      timestampMs: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const langMeta = getLanguageMeta();

    try {
      const assistantRes = await fetch('/api/assistant/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: raw,
          topic: initialTopicContext || 'German Grammar & Vocabulary',
          level: (profile.level || 'A1').split(/[\s·.]+/)[0] || 'A1',
          languageMode,
          nativeLanguageCode: langMeta.code,
          nativeLanguageName: langMeta.name,
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });
      if (assistantRes.ok) {
        const data = (await assistantRes.json()) as {
          explanation?: string;
          germanExample?: string;
          quickTip?: string;
          engineLabel?: string;
        };
        if (data.explanation) {
          setMessages((prev) => [
            ...prev,
            {
              id: `assistant_${Date.now()}`,
              role: 'assistant',
              text: String(data.explanation),
              germanExample: data.germanExample ? String(data.germanExample) : undefined,
              quickTip: data.quickTip ? String(data.quickTip) : undefined,
              engineLabel: String(data.engineLabel || 'DeutschMate AI'),
              languageLabel: langMeta.name,
              timestampMs: Date.now(),
            },
          ]);
          setIsLoading(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Backend AI Study Assistant unreachable, using offline tutor:', err);
    }

    const fallback = generateOfflineReply(raw);
    setMessages((prev) => [
      ...prev,
      {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        text: fallback.explanation,
        germanExample: fallback.germanExample,
        quickTip: fallback.quickTip,
        engineLabel: 'Offline German Tutor',
        languageLabel: langMeta.name,
        timestampMs: Date.now(),
      },
    ]);
    setIsLoading(false);
  };

  const insertChar = (char: string) => {
    setInputText((prev) => prev + char);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="AI Study Assistant"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-t-3xl sm:rounded-3xl max-w-2xl w-full h-[88dvh] sm:h-[620px] sm:max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 dark:border-[#39393A] flex items-center justify-between gap-2 bg-[#F8FAFC] dark:bg-[#1C1B1C]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl brand-gradient flex items-center justify-center text-white shrink-0 shadow-xs">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-sm sm:text-base text-[#1F1F1F] dark:text-white truncate">
                  AI Study Assistant
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2563EB]/10 dark:bg-[#2563EB]/20 text-[#1D4ED8] dark:text-[#7DD3FC] border border-[#2563EB]/25 whitespace-nowrap">
                  AI Tutor Ready
                </span>
              </div>
              <p className="text-[11px] text-[#5F6368] dark:text-[#9AA0A6] truncate">
                Doubt-clearing tutor for A1–C2 German
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onClose}
              title="Close Assistant"
              aria-label="Close AI Study Assistant"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#5F6368] dark:text-[#9AA0A6] hover:bg-slate-200 dark:hover:bg-[#282A2C] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Explanation Language Mode Toggle */}
        <div className="px-4 py-2 border-b border-slate-100 dark:border-[#39393A] flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-white dark:bg-[#1E1F20]">
          <span className="text-[11px] font-bold text-[#5F6368] dark:text-[#9AA0A6] shrink-0 mr-1">
            Explain in:
          </span>
          {[
            { id: 'english', label: '🇬🇧 English' },
            { id: 'german', label: '🇩🇪 Deutsch' },
            { id: 'malayalam', label: '🇮🇳 മലയാളം' },
            { id: 'native', label: `🌍 ${profile.nativeLanguageName || 'Native'}` },
          ].map((lang) => {
            const active = languageMode === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => setLanguageMode(lang.id as TutorLanguageMode)}
                className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-[#282A2C] text-[#5F6368] dark:text-[#C4C7C5] hover:bg-slate-200 dark:hover:bg-[#39393A]'
                }`}
              >
                {lang.label}
              </button>
            );
          })}
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id}
                className={`flex gap-2.5 sm:gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                    isUser
                      ? 'bg-[#2563EB] text-white'
                      : 'brand-gradient-soft text-[#1D4ED8] dark:text-[#7DD3FC] border border-[#2563EB]/25'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`max-w-[85%] rounded-3xl p-3.5 sm:p-4 text-xs sm:text-sm space-y-2.5 ${
                    isUser
                      ? 'bg-[#2563EB] text-white rounded-tr-xs shadow-xs'
                      : 'bg-[#F1F3F4] dark:bg-[#282A2C] text-[#1F1F1F] dark:text-[#E3E3E3] rounded-tl-xs border border-slate-200/70 dark:border-[#39393A]'
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>

                  {/* German Example Box */}
                  {m.germanExample && (
                    <div className="p-3 rounded-2xl bg-white dark:bg-[#131314] border border-[#2563EB]/25 text-[#1F1F1F] dark:text-white space-y-1.5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1D4ED8] dark:text-[#7DD3FC] flex items-center gap-1">
                          🇩🇪 Example Sentence
                        </span>
                        <button
                          type="button"
                          onClick={() => speakGerman(m.germanExample!, m.id)}
                          className="p-1.5 rounded-full text-[#1D4ED8] dark:text-[#7DD3FC] hover:bg-[#2563EB]/10 transition-colors"
                          title="Listen to German pronunciation"
                          aria-label="Listen to German pronunciation"
                        >
                          <Volume2
                            className={`w-3.5 h-3.5 ${
                              speakingMsgId === m.id ? 'animate-pulse text-[#0EA5E9]' : ''
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-xs font-semibold">{m.germanExample}</p>
                    </div>
                  )}

                  {/* Pro-Tip Box */}
                  {m.quickTip && (
                    <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-[11px]">
                      <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <span>{m.quickTip}</span>
                    </div>
                  )}

                  {m.engineLabel && !isUser && (
                    <div className="text-[10px] text-[#5F6368] dark:text-[#9AA0A6] pt-1">
                      via {m.engineLabel}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 items-center">
              <div className="w-8 h-8 rounded-full brand-gradient-soft flex items-center justify-center text-[#2563EB] dark:text-[#7DD3FC]">
                <Bot className="w-4 h-4 animate-spin" />
              </div>
              <div className="bg-[#F1F3F4] dark:bg-[#282A2C] rounded-2xl px-4 py-3 text-xs text-[#5F6368] dark:text-[#9AA0A6] flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#7DD3FC] animate-pulse" />
                <span>AI Tutor is thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick prompt chips */}
        <div className="px-4 pt-2 pb-1 border-t border-slate-100 dark:border-[#39393A] flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-white dark:bg-[#1E1F20]">
          <span className="text-[10px] font-bold text-[#5F6368] dark:text-[#9AA0A6] shrink-0">
            Quick:
          </span>
          {DEFAULT_QUICK_PROMPTS.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => void handleSendMessage(p)}
              className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#7DD3FC] bg-[#2563EB]/10 hover:bg-[#2563EB]/20 px-3 py-1.5 rounded-full whitespace-nowrap transition-colors shrink-0"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Umlaut Keys & Input Bar */}
        <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-[#F8FAFC] dark:bg-[#1C1B1C] border-t border-slate-200 dark:border-[#39393A] space-y-2">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            <span className="text-[10px] font-bold text-[#5F6368] dark:text-[#9AA0A6] mr-1 shrink-0">
              German keys:
            </span>
            {UMLAUTS.map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => insertChar(u)}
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
              placeholder="Ask any German grammar or sentence doubt..."
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-full border border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#1E1F20] text-xs sm:text-sm text-[#1F1F1F] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35 focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading}
              aria-label="Send doubt question"
              className="w-11 h-11 rounded-full brand-gradient hover:opacity-95 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-opacity shadow-xs"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
