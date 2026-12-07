import FeedPage from "../../page";

interface FeedTagPageProps {
  params: Promise<{ tag: string }>;
}

export default async function FeedTagPage({ params }: FeedTagPageProps) {
  const { tag } = await params;
  return <FeedPage searchParams={Promise.resolve({ tag })} />;
}
