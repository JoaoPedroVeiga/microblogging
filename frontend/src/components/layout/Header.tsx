"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-gray-200 dark:border-gray-800">
      <nav className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold">
          Blog
        </Link>
        <div className="flex gap-4">
          <Link href="/posts" className="hover:underline">
            Posts
          </Link>
          {user ? (
            <>
              <Link href="/profile" className="hover:underline">
                Perfil
              </Link>
              <button type="button" onClick={logout} className="hover:underline">
                Sair
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:underline">
                Entrar
              </Link>
              <Link href="/register" className="hover:underline">
                Registrar
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
