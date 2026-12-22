import { LegalPage, Operator, Support } from "../../components/legal.tsx";
import { APP_NAME } from "../../lib/config.ts";

export const metadata = { title: "Privacy policy" };
export const dynamic = "force-dynamic";

const HELD: [string, string, string][] = [
  ["Email address and plan", "To run your account", "Until you delete your account"],
  ["Password, stored only as a salted hash", "To log you in", "Until you delete your account"],
  ["Login session", "To keep you logged in", "30 days, or until you log out"],
  ["Failed login attempts, by email address", "To block password guessing", "15 minutes, then removed at the next login by anyone"],
  ["Which terms you accepted, and when", "To show that you agreed", "Until you delete your account"],
  ["How many times you use each tool each day", "To apply plan limits", "Until you delete your account"],
  ["Keywords you save, with their scores", "To show your list", "Until you remove them or delete your account"],
  ["Results from the AI tools, which can include short quotes from reviews you paste", "So you can open them again", "Until you delete them, 50 newer ones replace them, or you delete your account"],
  ["Connected shop: its name, number and encrypted Etsy access keys", "To read your shop when you ask", "Until you disconnect it or delete your account"],
];

export default function Page() {
  return (
    <LegalPage title="Privacy policy">
      <p>This policy explains what <Operator /> (&ldquo;we&rdquo;) does with personal information in {APP_NAME}. We are responsible for your account information. For personal information that comes from your connected Etsy shop, we act on your behalf as your service provider.</p>

      <h2>What we store</h2>
      <div className="scroll"><table>
        <thead><tr><th>Information</th><th>Why</th><th>How long</th></tr></thead>
        <tbody>{HELD.map(([what, why, long]) => <tr key={what}><td>{what}</td><td>{why}</td><td>{long}</td></tr>)}</tbody>
      </table></div>
      <p style={{ marginTop: 18 }}>We also keep public search and shop results from Etsy for up to one hour of use, to avoid asking Etsy twice. They are not linked to your account.</p>
      <p>Our server keeps technical error logs. These can include Etsy shop or listing numbers and error messages.</p>

      <h2>What we use without storing</h2>
      <ul>
        <li><strong>Your connected shop&rsquo;s listings</strong>, including drafts. We read them from Etsy when you press Grade, show you the result, and do not save them.</li>
        <li><strong>Drafts you paste into the grader</strong> and <strong>notes you give the listing writer</strong>. We do not save them or the text produced.</li>
        <li><strong>What you enter in the other AI tools</strong>, such as reviews or a listing. We save the result, titled with the start of your first answer, but not the rest of what you entered.</li>
      </ul>

      <h2>Your Etsy connection</h2>
      <p>We ask Etsy for two permissions: to read your shop details and to read your listings. We do not ask for your orders, buyers, messages, addresses or payment details, and we cannot change anything in your shop. You sign in on Etsy&rsquo;s own site, so we never see your Etsy password.</p>

      <h2>Who else receives information</h2>
      <ul>
        <li><strong>Etsy</strong> receives the keywords, listing numbers and shop names you look up. When you connect a shop, it also knows that you use {APP_NAME}.</li>
        <li><strong>Anthropic</strong> receives what you enter in the listing writer and the other AI tools, so its AI model can write the answer. We do not send your name or email address. Leave personal details out, including buyers&rsquo; names in reviews. Anthropic may keep requests for a limited time under its own policies.</li>
        <li><strong>Our hosting provider</strong> stores the database and runs the server for us.</li>
        <li><strong>Authorities</strong>, if the law requires it.</li>
      </ul>
      <p>We do not sell personal information, share it for advertising, or use it to train AI models. These companies may process information in countries other than yours.</p>

      <h2>Cookies</h2>
      <p>We use one cookie, which keeps you logged in. There are no advertising or analytics cookies.</p>

      <h2>Legal reasons</h2>
      <p>Where the law asks for a legal basis, we rely on our agreement with you to run your account and the tools, on our legitimate interest in keeping the service secure, and on legal duties where they apply.</p>

      <h2>Your choices and rights</h2>
      <ul>
        <li><strong>Disconnect a shop</strong> on the My shops page. Its access keys are deleted at once.</li>
        <li><strong>Delete your account</strong> on the Account page. Your account, saved keywords, AI results, usage counts and shop connections are deleted from our live database at once. Copies in backups last until those backups are replaced.</li>
        <li><strong>Ask us</strong> for a copy of your information, a correction, or to stop using it. Depending on where you live, these may be legal rights. You can also complain to your data protection authority.</li>
      </ul>

      <h2>Security</h2>
      <p>Etsy access keys are encrypted, passwords are hashed, and login sessions are stored in a form that cannot be reused if copied. No system is perfectly secure. If Etsy data in our care is exposed, or we suspect it was, we will tell the affected sellers and Etsy promptly, and within 24 hours of finding out.</p>

      <h2>Children</h2>
      <p>{APP_NAME} is for people aged 18 or older. We do not knowingly keep information about children.</p>

      <h2>Changes and contact</h2>
      <p>If we change this policy in a way that matters, we will ask you to accept the new version before you continue. For any question or request, write to <Support />.</p>
    </LegalPage>
  );
}
