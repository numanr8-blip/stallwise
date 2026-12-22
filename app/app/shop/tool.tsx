"use client";
import { ShopReportView } from "../../../components/shop-report.tsx";
import { ToolForm } from "../../../components/tool-form.tsx";
import { lookupShop } from "../../actions.ts";

export const ShopTool = () => (
  <ToolForm action={lookupShop} submit="Analyse shop" busy="Analysing…" inline result={(r) => <ShopReportView r={r} sample={!r.live} />}>
    <label>Shop name or link<input name="shop" placeholder="ShopName" required /></label>
  </ToolForm>
);
