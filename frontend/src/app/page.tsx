import Link from "next/link";

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-4">Bem-vindo ao Blog</h1>
      <p className="text-lg text-gray-600 dark:text-gray-400 mb-6">
        Explore os posts e participe da comunidade.
      </p>
      <Link
        href="/posts"
        className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Ver posts
      </Link>
    </div>
  );
}
