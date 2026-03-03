import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  // TODO: buscar post por id
  if (!id) notFound();

  return (
    <div className="container mx-auto px-4 py-8">
      <article>
        <h1 className="text-3xl font-bold mb-4">Post #{id}</h1>
        <p className="text-gray-600 dark:text-gray-400">Conteúdo do post.</p>
      </article>
    </div>
  );
}
