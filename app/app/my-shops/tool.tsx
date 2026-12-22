"use client";
import { ShopReportView } from "../../../components/shop-report.tsx";
import { ToolForm } from "../../../components/tool-form.tsx";
import { gradeMyShop } from "../../actions.ts";

export const MyShopTool = ({ shop }: { shop: number }) => (
  <ToolForm action={gradeMyShop} submit="Grade listings" busy="Grading…" inline
    result={(r) => r.analysed ? <ShopReportView r={r} own /> : <p>No listings in that group.</p>}>
    <input type="hidden" name="shop" value={shop} />
    <label>Listings<select name="state" defaultValue="active">
      <option value="active">Active</option><option value="draft">Drafts</option><option value="inactive">Inactive</option>
      <option value="expired">Expired</option><option value="sold_out">Sold out</option>
    </select></label>
  </ToolForm>
);
