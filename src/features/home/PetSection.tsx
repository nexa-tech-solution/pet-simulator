'use client';

import { usePetSound } from '@/hooks/usePetSound';
import { currentPet, customPets, feedbacks, isSleeping, petProfiles, stats } from '@/store/pet.store';
import { PETS } from '@/utils/constants/pet.constant';
import { getCustomPetAsPet, getPetDisplayName, getPetProfile, isBuiltInPetId } from '@/utils/helpers/pet.helper';
import { PetImageType } from '@/utils/types/pet.type';
import { Stack } from '@mantine/core';
import Rive from '@rive-app/react-canvas';
import { useAtom, useSetAtom } from 'jotai';
import { trackAction } from '@/store/progress.store';
import { PET_HAPPINESS_COOLDOWN_MS } from '@/utils/constants/progress.constant';
import Lottie from 'lottie-react';
import { Frown, Heart, MoonStar } from 'lucide-react';
import Image from 'next/image';
import { useMemo, useRef } from 'react';
import { FloatingText } from './FloatingText';

export default function PetSection() {
  const [currentPetAtom] = useAtom(currentPet);
  const [isSleepingAtom] = useAtom(isSleeping);
  const [customPetsAtom] = useAtom(customPets);
  const [petProfilesAtom] = useAtom(petProfiles);
  const [statsAtom, setStatsAtom] = useAtom(stats);
  const [feedbackAtom, setFeedbackAtom] = useAtom(feedbacks);
  const { play } = usePetSound();
  const track = useSetAtom(trackAction);
  const lastPetAt = useRef(0);

  const isBuiltInPet = useMemo(() => isBuiltInPetId(currentPetAtom), [currentPetAtom]);
  const selectedPet = useMemo(
    () => (isBuiltInPetId(currentPetAtom) ? PETS.get(currentPetAtom) : getCustomPetAsPet(customPetsAtom, currentPetAtom)),
    [currentPetAtom, customPetsAtom],
  );
  const selectedProfile = useMemo(() => getPetProfile(petProfilesAtom, currentPetAtom), [currentPetAtom, petProfilesAtom]);
  const displayName = useMemo(() => (selectedPet ? getPetDisplayName(selectedPet, selectedProfile) : ''), [selectedPet, selectedProfile]);
  const customImageUrl = useMemo(
    () => (!isBuiltInPet && selectedPet?.wakeup?.imageUrl ? selectedPet.wakeup.imageUrl : ''),
    [isBuiltInPet, selectedPet],
  );
  const selectedImage = useMemo<PetImageType | null>(
    () => (isSleepingAtom ? (selectedPet?.sleep ?? null) : (selectedPet?.wakeup ?? null)),
    [isSleepingAtom, selectedPet],
  );
  const petDisplayClass = useMemo(
    () =>
      isSleepingAtom
        ? 'h-[min(34dvh,320px)] w-[min(72vw,380px)]'
        : // Leaves room for the stats, streak card and nav without scrolling on a phone.
          'h-[min(38dvh,380px)] w-[min(72vw,420px)]',
    [isSleepingAtom],
  );
  const isHungry = (statsAtom?.hunger ?? 100) < 30;
  const isSleepy = (statsAtom?.energy ?? 100) < 30;

  // METHOD
  // Tapping is petting: a sound every time, but happiness only once per cooldown.
  const handlePet = () => {
    play();
    if (isSleepingAtom || Date.now() - lastPetAt.current < PET_HAPPINESS_COOLDOWN_MS) return;
    lastPetAt.current = Date.now();
    setStatsAtom((prev) => ({ ...prev, happiness: Math.min(100, prev.happiness + 2) }));
    setFeedbackAtom((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), text: '💖 +2', color: '#ec4899', x: `${35 + Math.random() * 30}%`, y: '35%' },
    ]);
    track('pet');
  };

  const removeFeedback = (id: number) => {
    setFeedbackAtom((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <Stack flex={1} align='center' justify='center' className='relative'>
      {/* Tap the pet to pet it. onClick covers both pointer and keyboard activation. */}
      <button
        type='button'
        aria-label={displayName}
        onClick={handlePet}
        className='cursor-pointer select-none border-0 bg-transparent p-0 transition-transform duration-200 active:scale-95'
      >
        {customImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={customImageUrl} alt={displayName} className={`${petDisplayClass} object-contain`} draggable={false} />
        ) : selectedImage?.imageType === 'rive' ? (
          <Rive key={currentPetAtom} src={selectedImage?.imageUrl} stateMachines={selectedImage?.stateMachines} className={petDisplayClass} />
        ) : selectedImage?.imageType === 'lottie' ? (
          <Lottie animationData={selectedImage?.imageUrl} loop={true} className={petDisplayClass} />
        ) : selectedImage?.imageType === 'image' ? (
          <Image src={selectedImage?.imageUrl} alt={displayName} unoptimized className={`${petDisplayClass} object-contain`} draggable={false} />
        ) : null}
      </button>

      {(isHungry || isSleepy) && !isSleepingAtom && (
        <div
          role='status'
          aria-live='polite'
          className='clay absolute left-4 top-[4%] z-30 flex items-center gap-2 rounded-[20px_20px_20px_6px]! px-3.5 py-2 text-[15px] font-bold sm:left-[12%]'
        >
          {isHungry ? (
            <Frown size={18} strokeWidth={2.5} className='text-accent' />
          ) : (
            <MoonStar size={18} strokeWidth={2.5} className='text-[#7357e6]' />
          )}
          {isHungry && isSleepy ? 'I’m hungry and sleepy!' : isHungry ? 'I’m a bit hungry…' : 'I’m so sleepy…'}
        </div>
      )}

      <div className='absolute top-1/4 right-1/4 z-20'>
        {!isSleepingAtom && <Heart className='animate-bounce fill-[#ff6b8b] text-[#ff6b8b]' size={28} />}
        {/* {!isSleeping && mood === 'sad' && (
          <div className='bg-blue-500 text-white font-bold text-xl px-3 py-1 rounded-full animate-pulse shadow-lg'>?</div>
        )} */}
        {isSleepingAtom && (
          <div className='flex flex-col -space-y-4 ml-8 -mt-4'>
            <span className='text-indigo-400 font-bold text-2xl animate-[floatUp_2s_infinite] opacity-0' style={{ animationDelay: '0s' }}>
              Z
            </span>
            <span className='text-indigo-400 font-bold text-3xl animate-[floatUp_2s_infinite] opacity-0' style={{ animationDelay: '0.5s' }}>
              Z
            </span>
            <span className='text-indigo-400 font-bold text-4xl animate-[floatUp_2s_infinite] opacity-0' style={{ animationDelay: '1s' }}>
              Z
            </span>
          </div>
        )}
      </div>

      <div className='absolute inset-0 pointer-events-none overflow-hidden'>
        {feedbackAtom?.map((f) => (
          <FloatingText key={f.id} {...f} onComplete={() => removeFeedback(f.id)} />
        ))}
      </div>
    </Stack>
  );
}
