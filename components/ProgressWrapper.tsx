import type { MateriMeta } from "@/lib/content-types";
import ProgressBar from "./ProgressBar";
import StatusBadge from "./StatusBadge";

interface ProgressWrapperProps {
  materis: Pick<MateriMeta, "semester" | "matkul" | "slug" | "isCompleted">[];
  showLabel?: boolean;
  showBadge?: boolean;
  showProgress?: boolean;
}

/**
 * Component that renders a ProgressBar + optional StatusBadge 
 * based on the completed status of materials in the database.
 */
export default function ProgressWrapper({
  materis,
  showLabel = true,
  showBadge = false,
  showProgress = true,
}: ProgressWrapperProps) {
  
  const done = materis.filter((m) => m.isCompleted).length;
  const total = materis.length;

  return (
    <>
      {showBadge && <StatusBadge done={done} total={total} />}
      {showProgress && <ProgressBar done={done} total={total} showLabel={showLabel} />}
    </>
  );
}
