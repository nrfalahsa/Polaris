import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { getMaterialById } from "@/lib/db/queries";
import EditMaterialClient from "./EditMaterialClient";

export default async function EditMaterialPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) notFound();

  const data = await getMaterialById(session.user.id, id);
  if (!data) notFound();

  return <EditMaterialClient initialData={data} materialId={id} />;
}
