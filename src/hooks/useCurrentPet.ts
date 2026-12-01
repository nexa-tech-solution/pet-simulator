'use client';

import { currentPet, customPets, petProfiles } from '@/store/pet.store';
import { PETS } from '@/utils/constants/pet.constant';
import { getCustomPetAsPet, getPetDisplayName, getPetProfile, isBuiltInPetId } from '@/utils/helpers/pet.helper';
import { useAtomValue } from 'jotai';
import { useMemo } from 'react';

/** The selected pet resolved to its full record and the name the user gave it. */
export const useCurrentPet = () => {
  const petId = useAtomValue(currentPet);
  const custom = useAtomValue(customPets);
  const profiles = useAtomValue(petProfiles);

  return useMemo(() => {
    const pet = isBuiltInPetId(petId) ? PETS.get(petId) : getCustomPetAsPet(custom, petId);
    return { petId, pet: pet ?? null, displayName: pet ? getPetDisplayName(pet, getPetProfile(profiles, petId)) : '' };
  }, [petId, custom, profiles]);
};
