export const SHARING = {
  delivery: ["Delivery companies", "Delivery companies, so your order can reach you."],
  production: ["A printing or production partner", "The printing or production partner that makes or sends some of my items."],
  accounting: ["Accounting software or an accountant", "My accountant or accounting software, for tax records."],
  storage: ["Cloud storage or email", "The email and online storage services I use to run the shop."],
} as const;
export type Share = keyof typeof SHARING;

export type PolicyInput = {
  shop: string; seller: string; email: string; country: string; years: number;
  sharing: Share[]; custom: boolean; newsletter: boolean; europe: boolean; date: string;
};

const list = (items: string[]) => items.map((i) => `- ${i}`).join("\n");

/** A plain-text policy that says only what the seller ticked. Topics follow Etsy's guidance for sellers. */
export function shopPolicy(p: PolicyInput): string {
  const years = `${p.years} year${p.years === 1 ? "" : "s"}`;
  const sections: [string, string][] = [
    ["", `This policy explains how ${p.seller}, who runs ${p.shop} on Etsy from ${p.country}, handles your personal information when you buy from the shop or send it a message. "I" and "me" mean ${p.seller}.\n\nEtsy has its own privacy policy, which covers what Etsy itself does with your information.`],
    ["What I collect", `Etsy passes me what I need to handle your order: your name, delivery address, email address and what you bought. I also see anything you write to me.${p.custom ? "\n\nIf you order something personalised, I also receive the details you send for it, such as names, dates or photos." : ""}`],
    ["Why I use it", list([
      "To make and send your order and to help if something goes wrong. I need this to carry out our contract.",
      "To keep the sales and tax records the law requires.",
      "To answer questions, prevent fraud and improve the shop. This is my legitimate interest in running it well.",
      ...(p.newsletter ? ["To send you shop news, only if you have agreed to it. You can stop it at any time."] : []),
    ]) + (p.newsletter ? "" : "\n\nI do not send marketing emails.")],
    ["Who I share it with", `I do not sell your information. I share only what is needed with:\n\n${list([
      "Etsy, which runs the marketplace.",
      ...p.sharing.map((s) => SHARING[s][1]),
      ...(p.newsletter ? ["The service that sends my shop news, if you have agreed to receive it."] : []),
      "Authorities or advisers, if the law requires it or I need to defend a legal claim.",
    ])}`],
    ["How long I keep it", `I keep order records for ${years}, or longer if tax law or an open dispute requires it. After that I delete them.${p.custom ? " I delete photos and personal details sent for a custom item once I no longer need them for the order." : ""}`],
    ...(p.europe ? [["Sending information abroad", "Some of the services above may store information outside your country, including outside the European Economic Area and the United Kingdom. When the law requires a safeguard for this, I use services that provide one, such as standard contractual clauses."] as [string, string]] : []),
    ["Your rights", `Depending on where you live, you can ask me to show you the information I hold about you, correct it, delete it, limit how I use it, or send you a copy. You can also object to how I use it${p.newsletter ? " and withdraw any consent you gave" : ""}. I may have to keep some records by law.${p.europe ? "\n\nIf you live in the European Economic Area or the United Kingdom, you can also complain to your local data protection authority." : ""}`],
    ["Contact", `For any privacy question or request, write to ${p.email} or message the shop through Etsy.\n\n${p.seller}\n${p.shop}, ${p.country}`],
  ];
  return `Privacy policy for ${p.shop}\nLast updated: ${p.date}\n\n${sections.map(([h, b]) => (h ? `${h}\n\n${b}` : b)).join("\n\n")}\n`;
}
