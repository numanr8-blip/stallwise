import Link from "next/link";
import { Law, LegalPage, Operator, Support } from "../../components/legal.tsx";
import { APP_NAME } from "../../lib/config.ts";

export const metadata = { title: "Terms of service" };
export const dynamic = "force-dynamic"; // reads the operator's details when requested, not at build time

export default function Page() {
  return (
    <LegalPage title="Terms of service">
      <p>These terms are an agreement between you and <Operator /> (&ldquo;we&rdquo;), who runs {APP_NAME}. You accept them by ticking the box when you create an account. If you accept for a business, you confirm that you are allowed to do so.</p>

      <h2>What {APP_NAME} does</h2>
      <p>{APP_NAME} helps Etsy sellers research keywords, grade listings, look up shops, draft listing text and estimate profit. If you connect your Etsy shop, we read your shop details and your listings, including unpublished ones. We cannot change your shop.</p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 18.</li>
        <li>Give an email address that is yours, and keep your password to yourself. Tell us if you think someone else has used your account.</li>
        <li>Connect only shops that you own or have the owner&rsquo;s permission to manage.</li>
      </ul>

      <h2>Scores are estimates</h2>
      <p>Demand, difficulty, opportunity, grades and revenue figures are our own calculations. They are not Etsy figures, and Etsy does not publish search volume. A good score does not promise ranking, sales or income. Results marked as sample data are invented for demonstration.</p>
      <p>The profit calculator uses the rates you enter. Check them against Etsy&rsquo;s current fees. It is not tax or financial advice.</p>

      <h2>Text written by AI</h2>
      <p>The listing writer and the other AI tools use an AI model, which can make mistakes. Their ideas are suggestions, not market data or legal advice. Check every statement before you publish it. You are responsible for your listings, including that they are accurate, respect other people&rsquo;s trademarks and copyright, and follow Etsy&rsquo;s rules. Between you and us, what you enter and the text produced from them are yours to use. Other people may receive similar text.</p>

      <h2>What you may not do</h2>
      <ul>
        <li>Copy, resell or bulk-download data from {APP_NAME}, or use bots to run it.</li>
        <li>Use it to copy other sellers&rsquo; products, photos or designs.</li>
        <li>Try to get around daily limits, reach other people&rsquo;s accounts, or disrupt the service.</li>
        <li>Use it to break the law or Etsy&rsquo;s terms.</li>
      </ul>

      <h2>Plans and payment</h2>
      <p>Each plan has daily limits, shown in the app. We do not take payments at present. If we start to, we will show you the price and the cancellation terms before you pay anything, and you will not be moved to a paid plan without agreeing.</p>

      <h2>Etsy&rsquo;s role</h2>
      <p>DISCLAIMER: THIS APPLICATION IS SOLELY PROVIDED BY <Operator /> (THE &ldquo;APPLICATION DEVELOPER&rdquo;). YOU ACKNOWLEDGE THAT ETSY, INC. AND ITS AFFILIATES ARE NOT THE APPLICATION DEVELOPER, DO NOT PROVIDE THE APPLICATION SERVICE, AND MAKE NO WARRANTIES OF ANY KIND WITH RESPECT TO THE APPLICATION OR DATA ACCESSED THROUGH IT.</p>
      <p>These terms create no obligation on Etsy. Your use of Etsy is covered by your own agreement with Etsy.</p>

      <h2>Your data</h2>
      <p>Our <Link href="/privacy">privacy policy</Link> explains what we hold and why, and is part of this agreement. For personal information that reaches us through your connected shop, we act as your service provider. We use it only to provide {APP_NAME} to you.</p>

      <h2>Ending the agreement</h2>
      <p>You can disconnect a shop or delete your account at any time in the app. We may suspend or close an account that breaks these terms, puts other people at risk, or that Etsy requires us to close. We will tell you why unless the law prevents it.</p>
      <p>{APP_NAME} depends on access that Etsy can change or withdraw. If we decide to close the service, we will give you at least 30 days&rsquo; notice where we can.</p>

      <h2>Warranties and liability</h2>
      <p>We provide {APP_NAME} &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we give no warranty that it will be accurate, uninterrupted or fit for a particular purpose.</p>
      <p>To the extent the law allows, we are not liable for lost profit, sales or data, or for indirect losses. Our total liability to you is limited to the amount you paid us in the 12 months before the claim, or 50 US dollars if that is more.</p>
      <p>Nothing in these terms limits liability that the law does not allow us to limit, or takes away rights you have as a consumer.</p>

      <h2>Changes</h2>
      <p>If we change these terms in a way that matters, we will ask you to accept the new version before you continue. If you decline, you can delete your account.</p>

      <h2>Law and contact</h2>
      <p>The law of <Law /> applies, along with any consumer protection you have where you live. Contact us first about a problem, and we will try to resolve it: <Support />.</p>
    </LegalPage>
  );
}
