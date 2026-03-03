"use client";

import Link from "next/link";

export function Sidebar() {
  return (
    <aside className="w-64 shrink-0 border-r border-gray-200 dark:border-gray-800 p-4">
      <nav className="flex flex-col gap-2">
        <Link href="/" className="hover:underline">
          Início
        </Link>
        <Link href="/posts" className="hover:underline">
          Posts
        </Link>
        <Link href="/profile" className="hover:underline">
          Perfil
        </Link>
      </nav>
    </aside>
  );
}
