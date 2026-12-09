/** Dữ liệu dùng chung cho các trang quản trị (server) */
import { kvGet } from "./content";
import type { Photo } from "../shared/groups";

export const photoCatalog = () => kvGet<Record<string, Photo>>("photos") ?? {};
export const englishDict = () => kvGet<Record<string, string>>("english") ?? {};
