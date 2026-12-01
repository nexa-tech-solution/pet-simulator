'use client';
import { ChatFooterSection } from '@/features/chat/ChatFooterSection';
import { ChatHeaderSection } from '@/features/chat/ChatHeaderSection';
import { ChatSection } from '@/features/chat/ChatSection';
import { HeaderSection } from '@/features/home/HeaderSection';

export default function ChatPage() {
  return (
    <div className='relative flex flex-1 flex-col w-full overflow-hidden'>
      <div className='sticky top-0 z-50'>
        <HeaderSection />
        <ChatHeaderSection />
      </div>
      <ChatSection />
      <ChatFooterSection />
    </div>
  );
}
