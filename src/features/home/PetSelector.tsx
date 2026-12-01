'use client';

import { AppPetAvatar } from '@/components/app-pet-avatar/AppPetAvatar';
import { usePetSound } from '@/hooks/usePetSound';
import { currentPet, customPets, petProfiles } from '@/store/pet.store';
import { PETS } from '@/utils/constants/pet.constant';
import { getPetDisplayName, getPetProfile } from '@/utils/helpers/pet.helper';
import { PetIdType, PetType } from '@/utils/types/pet.type';
import { useAtom, useAtomValue } from 'jotai';
import { Check } from 'lucide-react';
import { useMemo } from 'react';

/** Grid of every pet, built-in and custom. `onPicked` lets a sheet close itself after a pick. */
export const PetSelector = ({ onPicked }: { onPicked?: () => void }) => {
  const { play } = usePetSound();
  const [currentPetAtom, setCurrentPetAtom] = useAtom(currentPet);
  const customPetsAtom = useAtomValue(customPets);
  const petProfilesAtom = useAtomValue(petProfiles);

  const pets = useMemo<[PetIdType, PetType][]>(
    () => [
      ...Array.from(PETS.entries()),
      ...Object.values(customPetsAtom).map<[PetIdType, PetType]>((pet) => [
        pet.id,
        { id: pet.id, name: pet.name, wakeup: { imageUrl: pet.imageUrl, imageType: 'image' } },
      ]),
    ],
    [customPetsAtom],
  );

  return (
    <div className='grid grid-cols-3 gap-3 sm:grid-cols-4'>
      {pets.map(([petId, pet]) => {
        const displayName = getPetDisplayName(pet, getPetProfile(petProfilesAtom, petId));
        const selected = currentPetAtom === petId;
        return (
          <button
            key={petId}
            type='button'
            aria-pressed={selected}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setCurrentPetAtom(petId);
              // Preview the pet being picked, not the one still in the store.
              play(petId);
              onPicked?.();
            }}
            className={`clay clay-press relative flex touch-pan-y cursor-pointer flex-col items-center p-2 ${selected ? 'ring-[3px] ring-accent' : ''}`}
          >
            <span className='flex aspect-square w-full items-center justify-center overflow-hidden rounded-[18px] bg-tint-butter ring-1 ring-line'>
              <AppPetAvatar pet={pet} name={displayName} className='pointer-events-none h-full w-full' />
            </span>
            <span className='mt-1 max-w-full truncate text-sm font-bold'>{displayName}</span>
            {selected && (
              <span className='absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-white'>
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
