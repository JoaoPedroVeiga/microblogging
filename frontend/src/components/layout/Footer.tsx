import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-gray-200 dark:border-gray-800 mt-auto">
      <div className="container mx-auto px-4 py-6 text-center text-sm text-gray-600 dark:text-gray-400">
        <Link href="/" className="hover:underline">
          Blog
        </Link>
        {" · "}
        <Link href="/posts" className="hover:underline">
          Posts
        </Link>
      </div>
    </footer>
  );
}
