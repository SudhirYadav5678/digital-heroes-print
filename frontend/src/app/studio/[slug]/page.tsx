import Screen from "./screen";
export const metadata = { title: "Artwork studio" };
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <Screen slug={slug} />;
}
