'use client';

import { usePathname } from 'next/navigation';

export const Navigation = () => {
  const pathname = usePathname();

  return (
    <nav className="flex items-center">
      <div className="flex items-center rounded-full bg-black p-2 dark:bg-white">
        <h3 className="text-2xl font-bold text-white dark:text-black">_dd_</h3>
      </div>
    </nav>
  );
};
