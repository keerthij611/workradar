import Link from "next/link";
import { ownerName, type WorkItem } from "@/lib/engine";

export function Tags({ item }: { item: WorkItem }) {
  return (
    <span className="tags">
      <span className={`tag src-${item.source.toLowerCase()}`}>{item.source}</span>
      <span className="id">{item.id}</span>
      {item.status === "done" && <span className="tag good">Done</span>}
      {item.status === "snoozed" && <span className="tag">Snoozed: {item.snoozedUntil}</span>}
      {item.blockerState === "stuck" && <span className="tag bad">Stuck on {item.openBlocker}</span>}
      {item.blockerState === "waiting" && <span className="tag warn">Waiting for {item.openBlocker}</span>}
    </span>
  );
}

export function Row({ item, position }: { item: WorkItem; position?: number }) {
  return (
    <li>
      <Link href={`/item/${item.id}`} className="row">
        {position !== undefined && <span className="pos">{position}</span>}
        <span className="row-body">
          <strong>{item.title}</strong>
          <span className="muted">{item.reason}</span>
          <Tags item={item} />
        </span>
        <span className="owner">{ownerName(item.owner)}</span>
      </Link>
    </li>
  );
}
