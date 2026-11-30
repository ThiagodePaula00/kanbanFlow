import Workspace from "@/src/components/Workspace";

export default async function BoardPage({
  params,
}: {
  params: Promise<{ boardId: string }>;
}) {
  const { boardId } = await params;
  return <Workspace section="Overview" boardId={boardId} />;
}
