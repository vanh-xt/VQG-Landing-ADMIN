/** Đọc dữ liệu dựng sẵn của web khách. Chạy bằng tsx với tests/tsconfig.json (@/ trỏ về src của web). */
import * as S from "@/data/site";
import { ENGLISH } from "@/data/english";
import { P } from "@/data/photos";
import type { WebData } from "../src/lib/seed";

export const WEB_DATA = { ...S, ENGLISH, P } as unknown as WebData;
