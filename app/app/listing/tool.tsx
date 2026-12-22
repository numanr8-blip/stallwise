"use client";
import { GradeCard } from "../../../components/grade-card.tsx";
import { ToolForm } from "../../../components/tool-form.tsx";
import { SampleTag } from "../../../components/ui.tsx";
import { gradeDraft, gradeLink, type GradeResult } from "../../actions.ts";

const show = (r: GradeResult) => <GradeCard title={r.title} grade={r.grade}>{r.source === "sample" && <SampleTag />}</GradeCard>;

export const ListingTool = () => (
  <>
    <section className="stack">
      <h2>Grade a published listing</h2>
      <ToolForm action={gradeLink} submit="Grade listing" busy="Grading…" inline result={show}>
        <label>Etsy listing link<input name="link" placeholder="https://www.etsy.com/listing/1234567890" required /></label>
      </ToolForm>
    </section>
    <section className="stack">
      <h2>Or grade a draft</h2>
      <ToolForm action={gradeDraft} submit="Grade draft" busy="Grading…" result={show}>
        <label>Title<input name="title" maxLength={300} required /></label>
        <label>Tags<textarea name="tags" style={{ minHeight: 80 }} /><small>Separate with commas. Etsy allows 13, up to 20 characters each.</small></label>
        <label>Description<textarea name="description" /></label>
        <div className="row"><label>Number of photos<input name="images" type="number" min={0} max={20} defaultValue={1} /></label>
          <label className="check"><input name="video" type="checkbox" /> Has a video</label></div>
      </ToolForm>
    </section>
  </>
);
