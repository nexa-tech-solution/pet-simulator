'use client';

import { PetType } from '@/utils/types/pet.type';
import Rive from '@rive-app/react-canvas';
import Lottie from 'lottie-react';
import Image from 'next/image';

type AppPetAvatarProps = {
  pet: PetType;
  name: string;
  className: string;
};

/** Small awake portrait of any pet: Rive, Lottie, bundled image or a custom photo. */
export const AppPetAvatar = ({ pet, name, className }: AppPetAvatarProps) => {
  const image = pet.wakeup;
  if (!image) return null;
  if (image.imageType === 'rive') return <Rive key={pet.id} src={image.imageUrl} stateMachines={image.stateMachines} className={className} />;
  if (image.imageType === 'lottie') return <Lottie animationData={image.imageUrl} loop className={className} />;
  if (typeof image.imageUrl === 'string')
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image.imageUrl} alt={name} className={`${className} object-cover`} draggable={false} />;
  return <Image src={image.imageUrl} alt={name} unoptimized className={`${className} object-contain`} draggable={false} />;
};
