'use client';

import { useTranslations } from 'next-intl';
import { FALLBACK_TEXT, petChatService, ServerBusyError } from '@/services/geminiService';
import { isLocalChatSupported, isLocalModelDownloaded, LOCAL_MODEL_SIZE_LABEL, sendLocalMessage } from '@/services/localChatService';
import { capMessages, chatMessagesAtom, localAiAllowedAtom } from '@/store/chat.store';
import { buildChatMessages, type ChatMessage } from '@/utils/helpers/chat-prompt.helper';
import { currentPet, customPets, petProfiles, stats } from '@/store/pet.store';
import { useAppRouter } from '@/hooks/useAppRouter';
import { CHAT_COST, PETS } from '@/utils/constants/pet.constant';
import { getCustomPetAsPet, getPetDisplayName, getPetProfile, isBuiltInPetId } from '@/utils/helpers/pet.helper';
import { MessageType } from '@/utils/types/message.type';
import Rive from '@rive-app/react-canvas';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { progress, trackAction } from '@/store/progress.store';
import { levelFromXp } from '@/utils/helpers/progress.helper';
import Lottie from 'lottie-react';
import { Send, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export const ChatSection = () => {
  const t = useTranslations('chat');
  const tCommon = useTranslations('common');
  const router = useAppRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [currentPetAtom] = useAtom(currentPet);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  // `isTyping` only drives the dots and stops at the first token, so it cannot
  // gate input — a reply is still streaming after it flips false.
  const [isSending, setIsSending] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [shake, setShake] = useState(false);
  const [localAiAllowed, setLocalAiAllowed] = useAtom(localAiAllowedAtom);
  // A reply waiting on the user's OK to download the on-device model.
  const [localOffer, setLocalOffer] = useState<{ prompt: ChatMessage[]; show: (text: string) => void } | null>(null);
  const [localProgress, setLocalProgress] = useState<number | null>(null);

  const [customPetsAtom] = useAtom(customPets);
  const [petProfilesAtom] = useAtom(petProfiles);
  const [statsAtom, setStatsAtom] = useAtom(stats);

  const [messagesMap, setMessagesMap] = useAtom(chatMessagesAtom);
  const progressAtom = useAtomValue(progress);
  const track = useSetAtom(trackAction);

  const messages = useMemo(() => messagesMap[currentPetAtom] || [], [messagesMap, currentPetAtom]);
  const isBuiltInPet = useMemo(() => isBuiltInPetId(currentPetAtom), [currentPetAtom]);
  const pet = useMemo(
    () => (isBuiltInPetId(currentPetAtom) ? PETS.get(currentPetAtom)! : getCustomPetAsPet(customPetsAtom, currentPetAtom)!),
    [currentPetAtom, customPetsAtom],
  );
  const petProfile = useMemo(() => getPetProfile(petProfilesAtom, currentPetAtom), [currentPetAtom, petProfilesAtom]);
  const displayName = useMemo(() => getPetDisplayName(pet, petProfile), [pet, petProfile]);
  const customImageUrl = useMemo(() => (!isBuiltInPet && pet?.wakeup?.imageUrl ? pet.wakeup.imageUrl : ''), [isBuiltInPet, pet]);
  const canChat = useMemo(() => statsAtom.coins >= CHAT_COST, [statsAtom]);

  const chargeChat = useCallback(() => {
    // Floor at 0 — an unguarded subtraction is how the balance reached -35.
    setStatsAtom((prev) => ({ ...prev, coins: Math.max(0, prev.coins - CHAT_COST) }));
    track('chat');
  }, [setStatsAtom, track]);

  /** Server quota is gone: answer with the model running in the user's own browser. */
  const replyOnDevice = useCallback(async (prompt: ChatMessage[], show: (text: string) => void) => {
    setIsTyping(true);
    setIsSending(true);
    try {
      const reply = await sendLocalMessage(
        prompt,
        (partial) => {
          setIsTyping(false);
          setLocalProgress(null);
          show(partial);
        },
        (ratio) => setLocalProgress(ratio < 1 ? ratio : null),
      );
      show(reply || FALLBACK_TEXT);
    } catch (error) {
      console.error('On-device chat failed:', error);
      show(FALLBACK_TEXT);
    } finally {
      setLocalProgress(null);
      setIsTyping(false);
      setIsSending(false);
    }
  }, []);

  const rejectChat = useCallback(() => {
    setShake(true);
    setTimeout(() => setShake(false), 400);
  }, []);

  const handleSendMessage = useCallback(
    async (text: string) => {
      // Last line of defence: the button is disabled and handleSubmit checks
      // too, but nothing may spend coins the player does not have.
      if (statsAtom.coins < CHAT_COST) {
        rejectChat();
        return;
      }

      const userMsg: MessageType = {
        id: Date.now().toString(),
        role: 'user',
        text,
        timestamp: Date.now(),
      };

      setMessagesMap((prev) => ({
        ...prev,
        [pet.id]: capMessages([...(prev[pet.id] || []), userMsg]),
      }));

      setIsTyping(true);
      setIsSending(true);

      const petMsgId = `${Date.now() + 1}-pet`;

      // Upserts the streaming bubble: appends it on the first token, then
      // rewrites its text as more arrives.
      const upsertPetMessage = (value: string) =>
        setMessagesMap((prev) => {
          const list = prev[pet.id] || [];
          const last = list[list.length - 1];
          const next: MessageType[] =
            last?.id === petMsgId
              ? // Already streaming: rewrite in place, so no re-trim is needed.
                [...list.slice(0, -1), { ...last, text: value }]
              : capMessages([...list, { id: petMsgId, role: 'pet', text: value, timestamp: Date.now() }]);
          return { ...prev, [pet.id]: next };
        });

      // Lets the pet react to how it is actually being cared for.
      const context = `Your current state: hunger ${statsAtom.hunger}/100, happiness ${statsAtom.happiness}/100, energy ${statsAtom.energy}/100. Friendship level ${levelFromXp(progressAtom.xp)}. Your owner has visited ${progressAtom.streak.count} day(s) in a row.`;
      const history = messagesMap[pet.id] || [];
      // Not charged while the reply waits on the download prompt; accepting charges then.
      let charge = true;
      try {
        const response = await petChatService.sendMessage(pet, text, displayName, history, context, (partial) => {
          // Text is on screen now, so the typing dots have done their job.
          setIsTyping(false);
          upsertPetMessage(partial);
        });

        // Nothing streamed (request failed before the first token) — show the
        // fallback text the service returned.
        upsertPetMessage(response);
      } catch (error) {
        if (!(error instanceof ServerBusyError)) throw error;
        const prompt = buildChatMessages({ petName: pet.name, displayName, personality: pet.personality, context, message: text, history });
        if (!isLocalChatSupported()) upsertPetMessage(FALLBACK_TEXT);
        else if (localAiAllowed || (await isLocalModelDownloaded())) await replyOnDevice(prompt, upsertPetMessage);
        else {
          charge = false;
          setLocalOffer({ prompt, show: upsertPetMessage });
        }
      } finally {
        setIsTyping(false);
        setIsSending(false);
        if (charge) chargeChat();
      }
    },
    // messagesMap is read to send conversation history; without it here the
    // closure goes stale and the pet loses track of the conversation.
    [displayName, pet, setMessagesMap, messagesMap, statsAtom, rejectChat, progressAtom, chargeChat, localAiAllowed, replyOnDevice],
  );

  // Seed the greeting lazily, per pet, only when that pet has no transcript.
  // Depends on `messages` so it re-seeds if atomWithStorage hydrates an empty
  // map in after the first render.
  useEffect(() => {
    if (messages.length) return;
    const greeting = isBuiltInPet ? pet?.greeting : `Hi, I'm ${pet?.name}. I'm happy to be here with you.`;
    setMessagesMap((prev) =>
      prev[currentPetAtom]?.length
        ? prev
        : {
            ...prev,
            [currentPetAtom]: [{ id: `initial-${currentPetAtom}`, role: 'pet', text: greeting || 'Hello!', timestamp: Date.now() }],
          },
    );
  }, [messages.length, currentPetAtom, isBuiltInPet, pet, setMessagesMap]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping]);

  // Deleting the key rather than storing [] keeps localStorage tidy; either way
  // the greeting-seeding effect notices the empty transcript and restores the
  // greeting.
  const handleClearChat = () => {
    setMessagesMap((prev) => {
      const next = { ...prev };
      delete next[currentPetAtom];
      return next;
    });
    setIsConfirmOpen(false);
  };

  useEffect(() => {
    if (!isConfirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setIsConfirmOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isConfirmOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Catches Enter-to-submit, which bypasses the disabled button entirely.
    if (!canChat) {
      rejectChat();
      return;
    }
    if (inputText.trim()) {
      handleSendMessage(inputText.trim());
      setInputText('');
    }
  };

  const confirmModal = isConfirmOpen && (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm'
      onClick={() => setIsConfirmOpen(false)}
      role='dialog'
      aria-modal='true'
      aria-label={t('clearChatTitle')}
    >
      <div
        className='w-full max-w-sm bg-card dark:bg-slate-800 rounded-2xl p-6 shadow-2xl
          animate-[slideUp_0.25s_cubic-bezier(0.16,1,0.3,1)] flex flex-col gap-4'
        onClick={(event) => event.stopPropagation()}
      >
        <div className='flex items-start gap-3'>
          <div className='p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 shrink-0'>
            <Trash2 size={22} />
          </div>
          <div className='min-w-0'>
            <h3 className='font-black text-lg text-slate-800'>{t('clearChatTitle')}</h3>
            <p className='text-sm text-slate-500 dark:text-slate-400 mt-1'>{t('clearChatMessage', { name: displayName })}</p>
          </div>
        </div>

        <div className='flex justify-end gap-2'>
          <button
            type='button'
            onClick={() => setIsConfirmOpen(false)}
            className='h-10 px-4 rounded-xl bg-slate-200 dark:bg-slate-600 text-slate-700 text-sm font-bold
              flex items-center gap-2 hover:bg-slate-300 dark:hover:bg-slate-500 transition'
          >
            <X size={16} /> {tCommon('cancel')}
          </button>
          <button
            type='button'
            autoFocus
            onClick={handleClearChat}
            className='h-10 px-4 rounded-xl bg-red-500 text-white text-sm font-bold
              flex items-center gap-2 hover:bg-red-600 transition'
          >
            <Trash2 size={16} /> {tCommon('delete')}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className='clay mx-4 flex h-[62dvh] max-w-4xl flex-col self-stretch overflow-hidden p-0! md:mx-auto md:w-[calc(100%-2rem)]'>
      {/* Header */}
      <div className='flex items-center gap-3 border-b border-line bg-tint-sky p-3 text-ink'>
        {customImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={customImageUrl} alt={displayName} className='h-12 w-12 rounded-full border border-line bg-card object-cover' />
        ) : pet?.wakeup?.imageType === 'rive' ? (
          <Rive
            src={pet.wakeup.imageUrl}
            stateMachines={pet.wakeup.stateMachines}
            className='h-12 w-12 rounded-full border border-line bg-card'
            key={currentPetAtom}
          />
        ) : (
          <Lottie animationData={pet?.wakeup?.imageUrl} className='h-12 w-12 rounded-full border border-line bg-card' />
        )}

        <div className='flex-1 min-w-0'>
          <h2 className='truncate font-display text-xl font-bold leading-tight'>{displayName}</h2>
          <p className='text-xs font-semibold opacity-75'>{isTyping ? t('thinking') : t('alwaysHappy')}</p>
        </div>

        <button
          type='button'
          onClick={() => setIsConfirmOpen(true)}
          disabled={isSending || messages.length === 0}
          title={t('clearChat')}
          aria-label={t('clearChat')}
          className='clay-press flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-card text-ink transition-colors hover:bg-tint-accent disabled:cursor-not-allowed disabled:opacity-40'
        >
          <Trash2 size={18} />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className='flex-1 space-y-3 overflow-y-auto bg-wall/60 p-4'>
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-2xl border border-line px-4 py-2.5 text-[15px] font-semibold text-ink md:text-base
              ${msg.role === 'user' ? 'rounded-br-md border-transparent bg-accent text-white' : 'rounded-bl-md bg-card'}`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className='flex justify-start'>
            <div className='flex gap-1 rounded-2xl rounded-bl-md border border-line bg-card px-4 py-3'>
              <span className='h-2 w-2 animate-bounce rounded-full bg-ink/50' />
              <span className='h-2 w-2 animate-bounce rounded-full bg-ink/50 delay-75' />
              <span className='h-2 w-2 animate-bounce rounded-full bg-ink/50 delay-150' />
            </div>
          </div>
        )}
      </div>

      {localProgress !== null && (
        <div className='mx-4 mb-2 rounded-xl bg-tint-sky px-4 py-2.5 text-xs font-bold text-ink' role='status'>
          {t('localDownloading', { percent: Math.round(localProgress * 100) })}
          <div className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-track'>
            <div className='h-full rounded-full bg-accent transition-[width]' style={{ width: `${localProgress * 100}%` }} />
          </div>
        </div>
      )}

      {localOffer && (
        <div className='mx-4 mb-2 flex flex-col gap-2 rounded-xl border border-line bg-tint-sky px-4 py-3 text-ink' role='alert'>
          <p className='text-sm font-extrabold'>{t('localOfferTitle')}</p>
          <p className='text-xs font-semibold text-muted'>{t('localOfferBody', { size: LOCAL_MODEL_SIZE_LABEL, name: displayName })}</p>
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              onClick={() => {
                localOffer.show(FALLBACK_TEXT);
                setLocalOffer(null);
              }}
              className='clay-press cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold text-muted'
            >
              {t('localOfferLater')}
            </button>
            <button
              type='button'
              onClick={() => {
                setLocalAiAllowed(true);
                setLocalOffer(null);
                chargeChat();
                void replyOnDevice(localOffer.prompt, localOffer.show);
              }}
              className='btn-game cursor-pointer px-3.5 py-1.5 text-xs'
            >
              {t('localOfferAccept')}
            </button>
          </div>
        </div>
      )}

      {!canChat && (
        <div
          className='mx-4 mb-2 px-4 py-3 rounded-xl
    bg-yellow-100 dark:bg-yellow-900/30
    text-yellow-800 dark:text-yellow-300
    flex flex-col items-center gap-2 text-center'
        >
          <p className='text-xs font-semibold'>{t('needCoins', { coins: CHAT_COST })} 🪙</p>
          <p className='text-[11px] opacity-90'>{t('earnCoinsHint', { name: displayName })}</p>
          <button
            type='button'
            onClick={() => router.push('/')}
            className='mt-0.5 px-4 py-1.5 rounded-full text-xs font-semibold
              bg-yellow-400 hover:bg-yellow-500 dark:bg-yellow-600 dark:hover:bg-yellow-500
              text-yellow-950 shadow-sm transition active:scale-95'
          >
            {t('goEarnCoins')} 🏠
          </button>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className='flex items-center gap-2 border-t border-line p-3'>
        <input
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={t('placeholder', { name: displayName })}
          onClick={() => {
            if (!canChat) {
              setShake(true);
              setTimeout(() => setShake(false), 400);
            }
          }}
          aria-label={t('placeholder', { name: displayName })}
          className={`min-w-0 flex-1 rounded-full border border-line bg-card px-4 py-2.5 font-semibold text-ink placeholder:text-muted focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-300
    ${shake ? 'animate-[shake_0.4s]' : ''}
    ${!canChat ? 'cursor-not-allowed opacity-50' : ''}
  `}
        />
        <button
          type='submit'
          disabled={!canChat || !inputText.trim() || isSending || !!localOffer}
          aria-label='Send'
          className='clay-press flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-[#2f8fc4] text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none'
        >
          <Send size={19} strokeWidth={2.5} />
        </button>
      </form>

      {confirmModal}
    </div>
  );
};
