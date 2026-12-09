import { KINDS, STATUS_LABEL, type Kind, type Status } from "../lib/tickets-shared";

const COLOR: Record<Status, string> = {
  new: "bg-red-100 text-red-800",
  received: "bg-amber-100 text-amber-800",
  processing: "bg-sky-100 text-sky-800",
  done: "bg-green-100 text-green-800",
  cancelled: "bg-zinc-200 text-zinc-600",
};
export const StatusChip = ({ s }: { s: Status }) => <span className={`chip ${COLOR[s]}`}>{STATUS_LABEL[s]}</span>;
export const kindLabel = (k: string) => KINDS[k as Kind] ?? k;
export const fmtDate = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
