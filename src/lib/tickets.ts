import { one } from "../db";

export const newTicketCount = () => one<{ n: number }>("SELECT COUNT(*) n FROM tickets WHERE status = 'new'")?.n ?? 0;
