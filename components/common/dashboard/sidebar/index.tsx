'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, ListMusic, BarChart2, Users, Receipt, MessageSquare, Scale } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { FollowedPlaylistsList } from '@/components/playlist/FollowedPlaylistsList';
import { useIsMobile } from '@/hooks/use-mobile';
import { filterEnabledByFlag } from '@/lib/featureFlags';

const navItems = [
  { name: 'Explore', href: '/dashboard', icon: House },
  { name: 'Library', href: '/dashboard/library', icon: ListMusic },
  { name: 'My Playlist', href: '/dashboard/playlist', icon: ListMusic },
  { name: 'Transaction History', href: '/dashboard/transactions', icon: Receipt },
  { name: 'Messages', href: '/dashboard/messages', icon: MessageSquare },
  { name: 'Royalty Splits', href: '/dashboard/collaborators/royalties', icon: Scale },
  { name: 'Metrics', href: '#', icon: BarChart2 },
  // #637: the community page has no backend support yet.
  {
    name: 'Community',
    href: '/dashboard/community',
    icon: Users,
    featureFlag: 'communityVoting' as const,
  },
];

interface SidebarProps {
  openMobile: boolean;
  onOpenMobileChange: (open: boolean) => void;
}

const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = usePathname();
  const visibleNavItems = filterEnabledByFlag(navItems);

  return (
    <>
      <Link className="flex justify-left items-center mb-8" href="/">
        <Image alt="Logo" height={80} src="/logo.png" width={80} />
      </Link>

      <nav className="flex flex-col gap-2 mb-10">
        {visibleNavItems.map(({ name, href, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={name}
              className={`flex items-center gap-3 py-2 hover:bg-gradient-to-r hover:from-[#D2045B] hover:to-[#885FA8] hover:bg-clip-text hover:text-transparent font-semibold rounded-lg transition-all text-sm ${
                isActive
                  ? 'bg-gradient-to-r from-[#D2045B] to-[#885FA8] bg-clip-text text-transparent'
                  : 'text-[#A3A3A3] '
              }`}
              href={href}
              onClick={onNavigate}
            >
              <Icon className="text-white" size={18} />
              {name}
            </Link>
          );
        })}
      </nav>

      <FollowedPlaylistsList className="mb-10 max-h-[40vh] overflow-y-auto" />

      <div className="absolute flex flex-col bottom-20 left-4 text-xs font-bold text-gray-400 space-y-4">
        <Link
          className="hover:bg-gradient-to-r hover:from-[#D2045B] hover:to-[#885FA8] hover:bg-clip-text hover:text-transparent"
          href="#"
        >
          Legal
        </Link>
        <Link
          className="hover:bg-gradient-to-r hover:from-[#D2045B] hover:to-[#885FA8] hover:bg-clip-text hover:text-transparent"
          href="/privacy"
        >
          Privacy Policy
        </Link>
        <Link
          className="hover:bg-gradient-to-r hover:from-[#D2045B] hover:to-[#885FA8] hover:bg-clip-text hover:text-transparent"
          href="#"
        >
          Cookies
        </Link>
      </div>
    </>
  );
};

const Sidebar = ({ openMobile, onOpenMobileChange }: SidebarProps) => {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={onOpenMobileChange}>
        <SheetContent className="w-[16rem] p-5 bg-[#161616] border-[#2B2B2B]" side="left">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Dashboard navigation menu</SheetDescription>
          <SidebarContent onNavigate={() => onOpenMobileChange(false)} />
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside className="hidden md:block bg-[#161616] text-white w-45 h-screen px-5 py-6 fixed top-0 left-0 z-40 shadow-md transition-all duration-300">
      <SidebarContent />
    </aside>
  );
};

export default Sidebar;
