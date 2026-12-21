// src/pages/privacy.tsx
//
// Text mirrors "Privacy Policy - Trench Sports JK 11-16-2026" (last updated
// November 16, 2026). Keep the wording in sync with that document — change the
// document first, then this page.
import React, { useState } from "react";
import FooterLogo from "../components/footerLogo";
import { Link } from "react-router-dom";
import {
  IconActivity, IconSettings, IconLock, IconShield, IconUsers, IconUserCheck,
  IconClipboard, IconMail, IconFileText, IconCompass, IconCreditCard,
  IconScale, IconUser, IconPin, IconAlertTriangle, IconBan, type IconProps,
} from "../components/icons";
import { useSeo } from "../hooks/useSeo";

const LAST_UPDATED = "November 16, 2026";
const CONTACT_EMAIL = "support@trenchsports.ai";

/* ─── Helpers ────────────────────────────────────────────── */
function PolicyTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="ts-privacyTableWrap">
      <table className="ts-privacyTable">
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ContactLink = () => (
  <a href={`mailto:${CONTACT_EMAIL}`} className="ts-privacyLink">{CONTACT_EMAIL}</a>
);

/* ─── Section data ───────────────────────────────────────── */
type Section = {
  id: string;
  Icon: React.ComponentType<IconProps>;
  title: string;
  content: React.ReactNode;
};

const SECTIONS: Section[] = [
  {
    id: "about",
    Icon: IconFileText,
    title: "About this policy",
    content: (
      <>
        <p>
          At Trench Sports, we respect your privacy and are committed to protecting it through
          compliance with this privacy policy ("Policy"). Please read the following privacy policy
          to understand how we will treat your information we may collect from you or that you may
          provide on trenchsports.ai, our mobile apps, sensor hardware and firmware, and all
          software and applications integrated into the Services and any subsequent URL or software
          application which may replace them, and all associated websites, URLs, mobile
          applications and micro sites and all of our services, software, technical, and
          communications platform(s) available on and through our sites and mobile applications or
          otherwise on all platforms, and any related features (the "Services"), as well as our
          practices for collecting, using, maintaining, protecting, and disclosing that
          information. This policy applies to information we collect: (a) when you use the
          Services; (b) in e-mail, text and other electronic messages between you and Trench
          Sports; or (c) through forms you download or access from the Services.
        </p>
        <p>
          This Policy does not apply to information collected by: (a) us offline or through any
          other means, including on any third-party website; or (b) any third-party including
          through any application or content that may link to or be accessible from or on our
          Website.
        </p>
        <p>
          This Policy also details your choices regarding the use of your Personal Information
          (identified below) and how you can access and update it. This Policy was last updated
          on {LAST_UPDATED}.
        </p>
        <p>
          This Policy is a legally binding agreement between you ("User", "you" or "your") and
          Trench Sports LLC ("Trench Sports," "we," "us," or "our"). Please read this policy
          carefully to understand our policies and practices regarding your information and how we
          will treat it. If you do not agree with our policies and practices, your choice is not to
          use our Services. By accessing or using this Services, you agree to this privacy policy.
          This policy may change from time to time. Your continued use of the Services after we
          make changes is deemed to be acceptance of those changes, so please check the policy
          periodically for updates.
        </p>
      </>
    ),
  },
  {
    id: "international",
    Icon: IconCompass,
    title: "International visitors",
    content: (
      <>
        <p>
          Our Services are hosted and operated in the United States. We are a 'data controller'
          under the EU General Data Protection Regulation respecting certain Program data, and we
          may collect some 'personally identifiable information' as covered by the laws of other
          states. We are a 'data processor' on behalf of the Programs, who are the data controller
          respecting certain User data. The Services are intended for United States residents.
          Regardless of your location, any information you provide, including any Personal
          Information, will be transferred to and processed by a computer server located within
          the United States. If you are using this Services in the EU, any transfer of your data
          will be carried out in accordance with the law, to safeguard your privacy rights and in
          the unlikely event of a security breach, give you remedies, or any other similar
          approved mechanisms.
        </p>
      </>
    ),
  },
  {
    id: "collect",
    Icon: IconActivity,
    title: "Information we collect about you and how we collect it",
    content: (
      <>
        <p>
          We may collect several types of information from and about users of our Services,
          including your name, address, email address, telephone number, and other similar
          information that can be used to identify you ("Personal Information"). Specifically,
          when you use our Services, we may collect the following:
        </p>
        <ul className="ts-privacyList">
          <li>
            <strong>Information you provide to us</strong> when you fill in forms on our Services,
            including when you subscribe to our service, request further services, or when you
            report a problem with our Services; contact us; respond to surveys; or place an order.
          </li>
          <li><strong>Information we collect through automatic data collection technologies.</strong></li>
        </ul>
        <h4 className="ts-privacySub">Collection of Personal Information</h4>
        <p>
          We collect Personal Information when you fill out and submit an online form providing us
          Personal Information, such as your first and last name, mailing address, email address,
          Program (school), team name, telephone number, and other personally identifying
          information. We also collect data, which may include Personal Information, when your
          coaching staff enters it into the Service and when our sensors collect data on your
          athletic activities. Depending upon the activity, some of the information we ask you to
          provide is identified as mandatory and some as voluntary. If you do not provide the
          mandatory data with respect to a particular activity, you will not be able to engage in
          that activity. We collect, process, and use your personal data for specific purposes if
          you have given your consent to the collection, processing and use of specific personal
          data for such purposes. You may withdraw your consent any time.
        </p>
        <p>
          We may collect your Personal Information if processing is necessary for the purposes of
          our legitimate interests, except where such interest is overridden by your interest; or:
        </p>
        <ul className="ts-privacyList">
          <li>is required due to legal obligations or orders by public authorities or courts,</li>
          <li>is necessary to substantiate or protect legal claims or to defend against lawsuits, or</li>
          <li>serves to prevent abuse or other illegal activities.</li>
        </ul>
        <p>
          We will collect Personal Information from Users only if they voluntarily submit such
          information to us. Users can always refuse to supply Personal Information, except that
          it may prevent them from engaging in Services related activities. While the California
          Consumer Privacy Act (CCPA) primarily applies to for-profit businesses, our privacy
          practices align with CCPA's goals of transparency and security where relevant. See{" "}
          <em>Additional information for residents of certain states</em> below.
        </p>
      </>
    ),
  },
  {
    id: "automatic",
    Icon: IconSettings,
    title: "Automatic data collection technologies",
    content: (
      <>
        <p>
          As you navigate through and interact with our Services, we may use technology
          (collectively, "Automatic Data Collection Technologies") to collect certain information
          about equipment, actions, and patterns. We may use these technologies to collect
          information about your Service activities over time and across third-party services or
          other online services (behavioral tracking) integrated into or provided in connection
          with the Services.
        </p>
        <p>
          Automatic Data Collection Technologies collect non-personal identification information.
          This is information that does not by itself identify a specific individual. We gather
          certain information about you when you use the Service in several ways. This information
          is compiled and analyzed on both an individual and an aggregated basis. The information
          we collect automatically may include Personal Information or we may associate it with
          Personal Information we collect in other ways or receive from third parties.
        </p>
        <PolicyTable
          head={["Data", "Examples", "How we get it"]}
          rows={[
            ["Account", "Name, email, password, role, Program", "Signup and invite forms. Passwords are handled by our authentication provider and never stored in plain text"],
            ["Athlete profile", "Name, email, date of birth, height, weight, sport, position, team, city and state", "Entered by a Coach or Admin, or imported from a roster file"],
            ["Session performance", "Force readings, timing, impact location, angle, reaction time, acceleration, Strength Index, heatmaps, raw sensor data", "Recorded by the Bluetooth sensor and uploaded by the app"],
            ["Device", "Sensor ID, firmware version, app version, platform", "Read from the sensor and app when they connect"],
            ["Location", "GPS latitude, longitude and accuracy at session start", "Mobile app, only with your device's location permission. You can turn it off in Settings"],
            ["Usage and errors", "Screens viewed, app events, error reports linked to your account, Program and device", "Our own built-in telemetry. Error reports are scrubbed of athlete performance data"],
            ["On your device", "Sign-in session, preferences, sensor pairing, sessions waiting to upload", "Stored in your browser or app (local storage)"],
            ["Messages", "Emails and support requests you send us", "Email"],
          ]}
        />
        <p>
          Automatic Data Collection Technologies help us to improve our Services and to deliver a
          better and more personalized service, including by enabling us to: (a) store information
          about your preferences, allowing us to customize our Services according to your
          individual needs; (b) speed up your Services; and (c) recognize you when you return to
          our Services.
        </p>
        <div className="ts-privacyCallout">
          <span className="ts-privacyCalloutIcon"><IconShield size={18} /></span>
          <p>
            <strong>We do not use cookies, flash cookies or web beacons, and we do not track you
            across other websites.</strong> The Service uses your browser's or device's local
            storage to keep you signed in, remember your preferences, hold sessions that haven't
            finished uploading, and store a random identifier for that browser or device. You can
            clear this data at any time through your browser or device settings; doing so will
            sign you out.
          </p>
        </div>
        <p>
          Some content or applications connected to the Services are served by third-parties,
          content providers, and application providers. We do not control these third parties'
          tracking technologies or how they may be used. If you have any questions about an
          advertisement or other targeted content, you should contact the responsible provider
          directly.
        </p>
      </>
    ),
  },
  {
    id: "use",
    Icon: IconActivity,
    title: "Use and processing of collected information",
    content: (
      <>
        <p>
          Trench Sports processes your Personal Information to provide and improve our Services,
          manage accounts, and fulfill requests. We process this information based on consent,
          contractual necessity, or providing our Services.
        </p>
        <PolicyTable
          head={["Purpose", "Data used"]}
          rows={[
            ["Sign you in and control what each role can see", "Account, role, Program"],
            ["Build dashboards: summaries, heatmaps, force trends, Strength Index, leaderboards, fatigue and trend insights (features vary by tier)", "Session performance, athlete profile"],
            ["Compare and rank athletes within a Program", "Session performance, team and position"],
            ["Generate coaching insight cards with our own rules engine. No data is sent to outside AI providers", "Session performance"],
            ["Run the exports and integrations a Program turns on: CSV and raw exports, Partner API, Teamworks AMS", "The Program's session and athlete data, sent only where the Program directs"],
            ["Pair sensors, deliver firmware updates, and match offline sessions to the right athlete", "Device, on-device data"],
            ["Record where sessions take place, and link unclaimed sessions to the right sensor", "Location"],
            ["Fix bugs, monitor reliability, prevent abuse and plan features", "Usage and errors"],
            ["Answer support requests and send account emails such as invites and password resets", "Account, messages"],
            ["Meet legal obligations and enforce our Terms", "Any data needed for that purpose"],
          ]}
        />
        <div className="ts-privacyCallout ts-privacyCallout--purple">
          <span className="ts-privacyCalloutIcon"><IconBan size={18} /></span>
          <p>
            <strong>Product improvement and AI.</strong> We may use aggregated, de-identified
            statistics to improve our sensors and algorithms. We do not train AI models on data
            that identifies athletes. Before we change this, we will update this policy, give 14
            days' notice, and offer a way to opt out.
          </p>
        </div>
        <p>
          We use information that we collect about you or that you provide to us, including any
          Personal Information:
        </p>
        <ul className="ts-privacyList">
          <li>To present our Services and its contents to you;</li>
          <li>To provide you with information, products or services that you request from us;</li>
          <li>To fulfill any other purpose for which you provide it;</li>
          <li>To provide you with notices about your account;</li>
          <li>To carry out our obligations and enforce our rights arising from any contracts entered into between you and us, including for billing and collection;</li>
          <li>To notify you about changes to our Services or any products or services we offer or provide through it;</li>
          <li>To allow you to participate in interactive features on our Services;</li>
          <li>To administer our Services, including by monitoring and analyzing our Services traffic and usage patterns;</li>
          <li>In any other way we may describe when you provide the information;</li>
          <li>For any other purpose with your consent.</li>
        </ul>
      </>
    ),
  },
  {
    id: "sharing",
    Icon: IconUsers,
    title: "Who can see and receive data",
    content: (
      <>
        <ul className="ts-privacyList">
          <li>
            <strong>Within your Program.</strong> Athletes see only their own data. Coaches and
            Admins see athletes in their own Program. No Program can see another Program's data.
          </li>
          <li>
            <strong>Service providers.</strong> Companies that host and run the platform, such as
            Supabase (database, authentication and account email) and Vercel (hosting), plus
            providers we use for payments, email and support. They may use data only to provide
            services to us.
          </li>
          <li>
            <strong>Destinations your Program chooses.</strong> For example, Teamworks AMS or a
            partner using your Program's API key.
          </li>
          <li>
            <strong>Legal reasons.</strong> When the law or valid legal process requires it, or to
            protect someone's safety. Where we are allowed to, we will tell you first.
          </li>
          <li>
            <strong>Business transfers.</strong> If we are involved in a merger, acquisition or
            sale of assets, data may transfer. We will require the buyer to honor this policy.
          </li>
        </ul>
        <h4 className="ts-privacySub">Disclosure of information</h4>
        <p>
          Trench Sports will not share or disclose your Personal Information to third parties
          without your consent, except:
        </p>
        <ul className="ts-privacyList">
          <li>where necessary to provide Services,</li>
          <li>to comply with any court order, law or legal process, including to respond to any government or regulatory request,</li>
          <li>to fulfill the purpose for which you provide it;</li>
          <li>with your consent;</li>
          <li>to enforce or apply our Terms of Use and other agreements, including for billing and collection purposes;</li>
          <li>if we believe disclosure is necessary or appropriate to protect the rights, property, or safety of us, our community or others; or</li>
          <li>for any other purpose disclosed by us when you provide the information.</li>
        </ul>
        <div className="ts-privacyCallout">
          <span className="ts-privacyCalloutIcon"><IconShield size={18} /></span>
          <p>
            <strong>Trench Sports does not sell your Personal Information.</strong> Trench Sports
            does not collect any Sensitive Personal Information as defined by US Privacy Laws.
          </p>
        </div>
      </>
    ),
  },
  {
    id: "payment",
    Icon: IconCreditCard,
    title: "Payment processing",
    content: (
      <>
        <p>
          If you purchase the Services, you may be required to provide payment details, which will
          be processed through a third-party payment processor. Trench Sports does not store
          sensitive payment information directly.
        </p>
      </>
    ),
  },
  {
    id: "security",
    Icon: IconLock,
    title: "Managing and securing your information",
    content: (
      <>
        <h4 className="ts-privacySub">Managing information</h4>
        <p>
          You may delete certain Personal Information through your account settings on the
          Services. However, we may retain data as necessary to meet our legal obligations.
        </p>
        <h4 className="ts-privacySub">Security of information</h4>
        <p>
          The security of Personal Information is important to us, but no method of transmission
          over the Internet, or method of electronic storage is 100% secure. While we strive to
          use commercially acceptable means to protect Personal Information, we cannot guarantee
          its absolute security.
        </p>
        <h4 className="ts-privacySub">Exercising your rights</h4>
        <p>
          Users may exercise data rights under applicable law by contacting Trench Sports directly
          (please see the <em>Contact us</em> section below). We may require verification to
          process these requests to protect your privacy and security.
        </p>
        <p>We may, from time to time, send you e-mail if you have requested us to do so.</p>
      </>
    ),
  },
  {
    id: "eu",
    Icon: IconScale,
    title: "EU residents",
    content: (
      <>
        <p>
          The Services are for U.S. Users. If you are a data subject, EU residents may have the
          following legal rights: (A) the right of access to personal data relating to you; (B)
          the right to correct any mistakes in your personal information; (C) the right to
          restrict or object to your personal data being processed; (D) the right to receive
          and/or have your personal data ported to another data controller; (E) the right to
          erasure; (F) the right to provide instructions regarding the processing of your personal
          data after your death; (G) the right to stop receiving marketing emails; and (H)
          compensation for damage caused by contravention of the law.
        </p>
        <h4 className="ts-privacySub">A. Right to access to personal data relating to you</h4>
        <p>
          EU residents may ask to see what personal data we hold about you and be provided with:
          (1) a copy; (2) details of the purpose for which it is being or is to be processed; (3)
          details of the recipients or classes of recipients to whom it is or may be disclosed,
          including if they are overseas and what protections are used for those oversea
          transfers; (4) the period for which it is held (or the criteria we use to determine how
          long it is held); (5) any information available about the source of that data; and (6)
          whether we carry out an automated decision-making, or profiling, and where we do
          information about the logic involved and the envisaged outcome or consequences of that
          decision or profiling.
        </p>
        <p>
          See the <em>Contact us</em> section below for details of who to contact to make a
          request for your personal data. To help us find the information easily, please give us
          as much information as possible about the type of information you would like to see.
        </p>
        <h4 className="ts-privacySub">B. Right to correct any mistakes in your personal information</h4>
        <p>
          You can require us to correct any mistakes in your personal information, free of
          charge. If you would like to do this, please: (1) email, call or write to us (see the{" "}
          <em>Contact us</em> section below), (2) let us have enough information to identify you,
          and (3) let us know the information that is incorrect and how it should be corrected.
        </p>
        <h4 className="ts-privacySub">C. Right to restrict or prevent processing of personal data</h4>
        <p>
          You may request that we stop processing your personal data if: (1) you do not think
          that your data is accurate and we will start processing again once we have confirmed
          that it is accurate; (2) the processing is unlawful but you do not want us to erase your
          data; (3) we no longer need the personal data for our processing, but you need the data
          to establish, exercise or defend legal claims; or (4) you have objected to processing
          because you believe that your interests should override our legitimate interests.
        </p>
        <h4 className="ts-privacySub">D. Right to ask us to stop contacting you directly</h4>
        <p>
          You can ask us to stop contacting you at any time. If you would like to do this, please:
          (1) click on the link in the footer of any email you receive from us or on our behalf;
          or (2) contact us (please see the <em>Contact us</em> section below).
        </p>
        <h4 className="ts-privacySub">E. What will happen if your rights are breached?</h4>
        <p>
          If an EU resident's statutory rights are violated you may be entitled to remedies,
          including monetary damages.
        </p>
      </>
    ),
  },
  {
    id: "children",
    Icon: IconUser,
    title: "Children under the age of 13",
    content: (
      <>
        <p>
          Our Services is not intended for children under 13 years of age. No one under age 13
          may provide any information to or on the Services. We do not knowingly collect Personal
          Information from children under 13. If you are under 13, do not use or provide any
          information on this Services or on or through any of its features/register on the
          Services, make any purchases through the Services, or provide any information about
          yourself to us, including your name, address, telephone number, e-mail address or any
          screen name or user name you may use. If we learn we have collected or received Personal
          Information from a child under 13 without verification of parental consent, we will
          delete that information. If you believe we might have any information from or about a
          child under 13, please contact us (please see the <em>Contact us</em> section below).
        </p>
      </>
    ),
  },
  {
    id: "states",
    Icon: IconPin,
    title: "Additional information for residents of certain states",
    content: (
      <>
        <p>
          Residents of certain states, including California, Colorado, Connecticut, Nevada, Utah,
          Virginia, and Washington (the "States") may have additional rights. Where we collect
          Personal Information from residents of the States we comply with the consumer privacy
          laws and/or health data and privacy laws of the States ("US Privacy Laws"). This
          Supplemental US Privacy Notice applies to residents of the States ("you" or "your").
        </p>
        <p>For the purposes of this Section, the following categories of information are not Personal Information:</p>
        <ul className="ts-privacyList">
          <li>Publicly available information;</li>
          <li>Deidentified or aggregated data; or</li>
          <li>Information otherwise excluded from the scope of US Privacy Laws.</li>
        </ul>
        <p>This Supplemental Privacy Notice provides the following information to residents of the States:</p>
        <ul className="ts-privacyList">
          <li>Categories of Personal Information we collect;</li>
          <li>Purposes for which we use Personal Information;</li>
          <li>Categories of Personal Information we disclose to third parties;</li>
          <li>Categories of third parties to which we disclose Personal Information; and</li>
          <li>
            How residents of the States can exercise their rights under US Privacy Laws: the right
            to access, correct, or delete Personal Information; the right to obtain a portable copy
            of Personal Information; the right to limit the use of sensitive personal data in
            certain circumstances; and the right to opt out of targeted advertising, sales of
            personal data, or profiling.
          </li>
        </ul>
        <p>
          California residents have the right to notify the Privacy Enforcement &amp; Protection
          Unit of the California Attorney General's Office if you believe we have not handled your
          personal data in accordance with the laws.
        </p>

        <h4 className="ts-privacySub">Categories of non-sensitive Personal Information</h4>
        <p>
          The table below outlines the categories of Personal Information we may collect about
          residents of the States and whether and how they are disclosed to third parties. We
          collect Personal Information from the following sources: directly from our Users, and
          inferences from your activity.
        </p>
        <PolicyTable
          head={["Category", "Examples", "Purpose(s)", "Disclosure to a 3rd party", "Retention period"]}
          rows={[
            [
              <strong>A. Identifiers</strong>,
              "Name, mailing address, email address, phone number, program name, team name, city, state",
              "To communicate with you about your orders or purchases, your account, and your requests for information; to provide support in response to your communications with us; to send you updates about new products and offers that may be of interest to you; to tailor your experience at our Services, showing you content that we think you might be interested in",
              "This data may be disclosed to Processors",
              "For as long as necessary to fulfill our legitimate business purposes",
            ],
            [
              <strong>B. Internet / Electronic Activity</strong>,
              "Information automatically collected from your browser, such as your browser type, viewed webpages, links that are clicked, IP address, mobile device identifier or other unique identifier, sites or apps visited before coming to our Services, the amount of time you spend viewing or using the Services, the number of times you return, or other click-stream or site usage data, emails we send that you open, forward, or click through to our Services",
              "To improve our Services, customer service, and user experience",
              "This data may be disclosed to Processors",
              "For as long as necessary to fulfill our legitimate business purposes",
            ],
            [
              <strong>C. Imprecise Geolocational Data</strong>,
              "Information automatically collected from your device, such as your internet service provider's address; your internet protocol or IP address; your MAC address; your operating system; and the type of handheld or mobile device used to link to the web page",
              "To improve our Services, customer service, and user experience",
              "This data may be disclosed to Processors",
              "For as long as necessary to fulfill our legitimate business purposes",
            ],
          ]}
        />

        <h4 className="ts-privacySub">Disclosing personal data</h4>
        <p>
          We disclose Personal Information to the following categories of third parties:{" "}
          <strong>Processors.</strong> We use processors to securely handle Personal Information
          on our behalf and only on our instructions. These companies may not use your Personal
          Information for their own purposes.
        </p>

        <h4 className="ts-privacySub">Exercising your Personal Information rights</h4>
        <p>Residents of the States may have the following rights under US Privacy Laws:</p>
        <p>
          <strong>The Right to Access/Know.</strong> You have the right to request any or all of
          the following information relating to your Personal Information we have collected and
          disclosed in the last 12 months, upon verification of your identity:
        </p>
        <ul className="ts-privacyList">
          <li>The specific pieces of information we have collected about you;</li>
          <li>The categories of Personal Information we have collected about you;</li>
          <li>The categories of sources of the Personal Information;</li>
          <li>The categories of Personal Information that we have disclosed to third parties for a business purpose, and the categories of recipients to whom this information was disclosed;</li>
          <li>The categories of Personal Information we have sold and the categories of third parties to whom the information was sold; and</li>
          <li>The business or commercial purposes for collecting or selling the Personal Information.</li>
        </ul>
        <p>
          You have the right to receive your Personal Information in a structured and commonly
          used format so that it can be transferred to another entity ("data portability").
        </p>
        <p>
          <strong>The Right to Request Deletion.</strong> You have the right to request the
          deletion of Personal Information we have collected from you, subject to certain
          exceptions.
        </p>
        <p>
          <strong>The Right to Opt Out of Personal Information Sales or Sharing.</strong> You have
          the right to opt-out of the sale or share of your Personal Information by a business.
        </p>
        <p>
          <strong>Do Not Disclose My Sensitive Personal Information.</strong> You have the right
          to limit how your sensitive Personal Information is disclosed with third parties. We do
          not collect any sensitive Personal Information.
        </p>
        <p>
          <strong>Right to Correct/Right to Rectification.</strong> In certain circumstances, you
          have the right to request correction of any inaccurate Personal Information. Upon
          verifying the validity of your request, we will use commercially reasonable efforts to
          correct your Personal Information as directed, taking into account the nature of your
          Personal Information and the purposes of maintaining your Personal Information.
        </p>
        <p>
          If you are a resident of a State, you can submit a request to exercise your Personal
          Information rights under US Privacy Laws by contacting us (please see the{" "}
          <em>Contact us</em> section below). To protect your privacy, we may need to authenticate
          your identity before we respond to your rights request. We will use commercially
          reasonable efforts to verify your identity for this purpose. Any information you provide
          to authenticate your identity will only be used to process your rights request. Please
          be aware that we do not accept or process rights requests through other means (e.g., via
          fax or social media).
        </p>
        <p>
          We will respond to your rights request within 45 days, though in certain cases we may
          inform you that we will need up to another 45 days to act on your request. If we suspect
          fraudulent or malicious activity on or from your account, we will delay taking action on
          your request until we can appropriately verify your identity and the request as
          authentic. Also note that each of the rights are subject to certain exceptions. If you
          believe our response to your rights request is insufficient, you can appeal our decision
          by contacting us (please see the <em>Contact us</em> section below) and we will inform
          you of our final decision within 45 days.
        </p>
        <p>
          We reserve the right to decline to process, or charge a reasonable fee for, requests
          that are manifestly unfounded, excessive, or repetitive.
        </p>
      </>
    ),
  },
  {
    id: "other",
    Icon: IconAlertTriangle,
    title: "Do Not Track, social media & data breaches",
    content: (
      <>
        <h4 className="ts-privacySub">Do Not Track signals</h4>
        <p>
          The Service does not respond to "Do Not Track" signals. However, we limit Personal
          Information collection as outlined in this Policy.
        </p>
        <h4 className="ts-privacySub">Social media features</h4>
        <p>
          Our Services may include social media buttons to help you engage with Trench Sports.
          Interaction with these features is subject to each platform's privacy policy.
        </p>
        <h4 className="ts-privacySub">Data breach</h4>
        <p>
          In the event of a data breach, Trench Sports will take appropriate steps to mitigate
          harm and notify affected individuals as required by federal and state data breach
          notification laws. We are committed to transparency and will provide timely updates
          regarding any incidents affecting your personal information.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    Icon: IconClipboard,
    title: "Changes and amendments",
    content: (
      <>
        <p>
          Trench Sports reserves the right to modify this Policy as necessary to comply with legal
          requirements or to reflect our practices. Any changes will be effective upon posting the
          revised policy on our website. Continued use of the Services constitutes acceptance of
          any updates to this Policy.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    Icon: IconMail,
    title: "Contact us",
    content: (
      <>
        <p>
          If you have any questions or wish to exercise your rights, please contact us at:
        </p>
        <p>
          <strong>Trench Sports</strong><br />
          Email: <ContactLink />
        </p>
      </>
    ),
  },
];

/* ─── Component ─────────────────────────────────────────── */
export default function Privacy() {
  useSeo({
    title: "Privacy Policy | Trench Sports",
    description: "How Trench Sports collects, uses, and protects athlete and coach data.",
    canonical: "/privacy",
  });
  const [openSection, setOpenSection] = useState<string | null>("about");

  function toggle(id: string) {
    setOpenSection((prev) => (prev === id ? null : id));
  }

  return (
    <div className="ts-landing ts-privacy">

      {/* ── HERO ────────────────────────────────────────────── */}
      <section className="ts-hero ts-privacyHero">
        <div className="ts-heroInner ts-privacyHeroInner">
          <div className="ts-pill">
            <span className="ts-dot" />
            Privacy Policy
          </div>

          <h1 className="ts-h1" style={{ textAlign: "center" }}>
            Your data.&nbsp;
            <span className="ts-gradientText">Your rules.</span>
          </h1>

          <p className="ts-sub" style={{ textAlign: "center", maxWidth: 540, margin: "0 auto" }}>
            Trench Sports does not sell your Personal Information. This policy explains what we
            collect, how we use it, and who can see it.
          </p>

          <div className="ts-privacyMetaRow">
            <div className="ts-privacyMetaPill">
              <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              Last updated: {LAST_UPDATED}
            </div>
          </div>
        </div>
      </section>

      {/* ── COMMITMENT CARDS ────────────────────────────────── */}
      <section className="ts-section">
        <div className="ts-container">
          <div className="ts-sectionTitleRow">
            <h2 className="ts-h2">At a glance</h2>
            <p className="ts-muted">The short version. The full policy below governs.</p>
          </div>

          <div className="ts-privacyCommitGrid">
            {[
              {
                Icon: IconShield,
                title: "We don't sell your data",
                body: "Trench Sports does not sell your Personal Information. We do not use cookies, flash cookies or web beacons, and we do not track you across other websites.",
              },
              {
                Icon: IconUserCheck,
                title: "Your Program only",
                body: "Athletes see only their own data. Coaches and Admins see athletes in their own Program. No Program can see another Program's data.",
              },
              {
                Icon: IconBan,
                title: "No AI training on athlete identities",
                body: "We do not train AI models on data that identifies athletes. Before we change this, we will give 14 days' notice and offer a way to opt out.",
              },
            ].map((c) => (
              <div key={c.title} className="ts-privacyCommitCard">
                <div className="ts-privacyCommitGlow" />
                <span className="ts-privacyCommitIcon"><c.Icon size={28} /></span>
                <h3 className="ts-h3" style={{ margin: "10px 0 6px", fontSize: 16 }}>{c.title}</h3>
                <p className="ts-muted" style={{ fontSize: 13, margin: 0 }}>{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ACCORDION SECTIONS ──────────────────────────────── */}
      <section className="ts-section">
        <div className="ts-container">
          <div className="ts-sectionTitleRow">
            <h2 className="ts-h2">Full policy</h2>
            <p className="ts-muted">Click any section to expand.</p>
          </div>

          <div className="ts-privacyAccordion">
            {SECTIONS.map((sec) => {
              const isOpen = openSection === sec.id;
              return (
                <div
                  key={sec.id}
                  className={`ts-privacySection ${isOpen ? "open" : ""}`}
                >
                  <button
                    className="ts-privacySectionBtn"
                    onClick={() => toggle(sec.id)}
                    aria-expanded={isOpen}
                  >
                    <span className="ts-privacySectionLeft">
                      <span className="ts-privacySectionEmoji"><sec.Icon size={20} /></span>
                      <span className="ts-privacySectionTitle">{sec.title}</span>
                    </span>
                    <span className="ts-privacyChevron" aria-hidden>
                      <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path d="M19 9l-7 7-7-7"/>
                      </svg>
                    </span>
                  </button>

                  <div className="ts-privacySectionBody">
                    <div className="ts-privacySectionBodyInner">
                      {sec.content}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CONTACT CTA ─────────────────────────────────────── */}
      <section className="ts-section">
        <div className="ts-container">
          <div className="ts-privacyCtaCard">
            <div className="ts-privacyCtaGlow" />
            <div className="ts-privacyCtaContent">
              <span style={{ display: "inline-flex", color: "var(--accent)", lineHeight: 1 }}><IconMail size={32} /></span>
              <div>
                <h3 className="ts-h3" style={{ margin: "0 0 6px" }}>Questions about your privacy?</h3>
                <p className="ts-muted" style={{ margin: 0, fontSize: 14 }}>
                  We're a small team and we read every message. If anything in this policy is unclear
                  or you want to exercise your data rights, reach out directly.
                </p>
              </div>
            </div>
            <div className="ts-privacyCtaActions">
              <a href={`mailto:${CONTACT_EMAIL}`} className="ts-btnPrimary">
                Email us
              </a>
              <Link to="/contact" className="ts-btnSecondary">
                Contact page
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────── */}
      <footer className="ts-footer">
        <div className="ts-container ts-footerRow">
          <div className="ts-footerBrand"><FooterLogo /></div>
          <div className="ts-footerLinks">
            <Link to="/">Home</Link>
            <Link to="/signup">Signup</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div className="ts-footerCopy">© {new Date().getFullYear()} Trench Sports</div>
        </div>
      </footer>

      {/* ── PAGE-SCOPED STYLES ──────────────────────────────── */}
      <style>{`

        /* ── Hero ── */
        .ts-privacyHero {
          padding: 80px 20px 60px;
          text-align: center;
        }
        .ts-privacyHeroInner {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          max-width: 680px;
          margin: 0 auto;
        }
        .ts-privacyMetaRow {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: center;
          margin-top: 4px;
        }
        .ts-privacyMetaPill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          border-radius: 99px;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.10);
          font-size: 12px;
          font-weight: 700;
          color: var(--muted);
          letter-spacing: 0.2px;
        }

        /* ── Commitment cards ── */
        .ts-privacyCommitGrid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 16px;
          margin-top: 28px;
        }
        .ts-privacyCommitCard {
          position: relative;
          overflow: hidden;
          background: var(--panel);
          border: 1px solid rgba(180,0,255,0.22);
          border-radius: 20px;
          padding: 26px 22px;
          display: flex;
          flex-direction: column;
          transition: border-color 160ms ease, transform 160ms ease;
        }
        .ts-privacyCommitCard:hover {
          border-color: rgba(180,0,255,0.45);
          transform: translateY(-2px);
        }
        .ts-privacyCommitGlow {
          position: absolute;
          top: -30px; right: -30px;
          width: 120px; height: 120px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(180,0,255,0.16) 0%, transparent 70%);
          pointer-events: none;
        }
        .ts-privacyCommitIcon {
          display: inline-flex;
          align-items: center;
          color: var(--accent);
          line-height: 1;
        }

        /* ── Accordion ── */
        .ts-privacyAccordion {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-top: 28px;
        }
        .ts-privacySection {
          background: var(--panel);
          border: 1px solid var(--panel-border);
          border-radius: 18px;
          overflow: hidden;
          transition: border-color 160ms ease;
        }
        .ts-privacySection.open {
          border-color: rgba(180,0,255,0.36);
          box-shadow: 0 0 0 2px rgba(180,0,255,0.08);
        }
        .ts-privacySectionBtn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 20px 22px;
          background: transparent;
          border: none;
          cursor: pointer;
          text-align: left;
          color: var(--text);
          transition: background 160ms ease;
        }
        .ts-privacySectionBtn:hover {
          background: rgba(180,0,255,0.05);
        }
        .ts-privacySectionLeft {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .ts-privacySectionEmoji {
          display: inline-flex;
          align-items: center;
          color: var(--accent);
          line-height: 1;
          flex-shrink: 0;
        }
        .ts-privacySectionTitle {
          font-size: 15px;
          font-weight: 800;
          letter-spacing: 0.1px;
        }
        .ts-privacyChevron {
          flex-shrink: 0;
          color: var(--muted);
          display: flex;
          transition: transform 240ms cubic-bezier(0.4,0,0.2,1), color 160ms;
        }
        .ts-privacySection.open .ts-privacyChevron {
          transform: rotate(180deg);
          color: var(--accent);
        }
        .ts-privacySectionBody {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 280ms cubic-bezier(0.4,0,0.2,1);
        }
        .ts-privacySection.open .ts-privacySectionBody {
          grid-template-rows: 1fr;
        }
        .ts-privacySectionBodyInner {
          overflow: hidden;
          min-height: 0;
        }
        .ts-privacySectionBodyInner p,
        .ts-privacySectionBodyInner ul {
          margin: 0 0 14px;
          padding: 0 22px;
          font-size: 14px;
          line-height: 1.7;
          color: var(--muted);
        }
        .ts-privacySectionBodyInner p:first-child {
          padding-top: 4px;
        }
        .ts-privacySectionBodyInner p:last-child,
        .ts-privacySectionBodyInner ul:last-child {
          padding-bottom: 22px;
          margin-bottom: 0;
        }
        .ts-privacySectionBodyInner strong {
          color: var(--text);
          font-weight: 800;
        }

        /* ── List inside accordion ── */
        .ts-privacyList {
          list-style: none !important;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding-left: 22px !important;
          padding-right: 22px !important;
        }
        .ts-privacyList li {
          position: relative;
          padding-left: 18px;
          font-size: 14px;
          line-height: 1.65;
          color: var(--muted);
        }
        .ts-privacyList li::before {
          content: "";
          position: absolute;
          left: 0;
          top: 9px;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: rgba(180,0,255,0.6);
        }

        /* ── Callout block ── */
        .ts-privacyCallout {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px 18px;
          border-radius: 14px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.10);
          margin: 0 22px 14px !important;
        }
        .ts-privacyCallout--purple {
          background: rgba(180,0,255,0.07);
          border-color: rgba(180,0,255,0.28);
        }
        .ts-privacyCallout p {
          padding: 0 !important;
          margin: 0 !important;
          font-size: 13.5px !important;
        }
        .ts-privacyCalloutIcon {
          display: inline-flex;
          align-items: center;
          color: var(--accent);
          line-height: 1.4;
          flex-shrink: 0;
        }

        /* ── Security cards ── */
        .ts-privacySecurityGrid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
          gap: 10px;
          margin: 0 22px 14px !important;
          padding: 0 !important;
        }
        .ts-privacySecCard {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 14px 10px;
          background: rgba(255,255,255,0.04);
          border: 1px solid var(--panel-border);
          border-radius: 14px;
          text-align: center;
          font-size: 13px;
          font-weight: 800;
          color: var(--text);
          transition: border-color 160ms;
        }
        .ts-privacySecCard:hover {
          border-color: rgba(180,0,255,0.28);
        }
        .ts-privacySecIcon {
          display: inline-flex;
          align-items: center;
          color: var(--accent);
          line-height: 1;
          margin-bottom: 2px;
        }

        /* ── Sub-headings & tables inside accordion ── */
        .ts-privacySub {
          margin: 6px 0 8px;
          padding: 0 22px;
          font-size: 14px;
          font-weight: 800;
          color: var(--text);
        }
        .ts-privacyTableWrap {
          margin: 0 22px 14px;
          overflow-x: auto;
          border: 1px solid var(--panel-border);
          border-radius: 14px;
        }
        .ts-privacyTable {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          line-height: 1.55;
          color: var(--muted);
        }
        .ts-privacyTable th {
          text-align: left;
          padding: 10px 12px;
          font-weight: 800;
          color: var(--text);
          background: rgba(180,0,255,0.07);
          white-space: nowrap;
        }
        .ts-privacyTable td {
          padding: 10px 12px;
          vertical-align: top;
          border-top: 1px solid var(--panel-border);
          min-width: 140px;
        }
        .ts-privacyTable td:first-child { color: var(--text); font-weight: 700; }

        /* ── Link inside accordion ── */
        .ts-privacyLink {
          color: var(--accent);
          font-weight: 700;
          text-decoration: none;
          transition: opacity 160ms;
        }
        .ts-privacyLink:hover { opacity: 0.75; }

        /* ── CTA card ── */
        .ts-privacyCtaCard {
          position: relative;
          overflow: hidden;
          background: var(--panel);
          border: 1px solid rgba(180,0,255,0.28);
          border-radius: 24px;
          padding: 32px 28px;
          display: flex;
          flex-direction: column;
          gap: 22px;
        }
        @media (min-width: 640px) {
          .ts-privacyCtaCard {
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
          }
        }
        .ts-privacyCtaGlow {
          position: absolute;
          top: -50px; left: -50px;
          width: 220px; height: 220px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(180,0,255,0.14) 0%, transparent 70%);
          pointer-events: none;
        }
        .ts-privacyCtaContent {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          flex: 1;
          min-width: 0;
        }
        .ts-privacyCtaActions {
          display: flex;
          gap: 10px;
          flex-shrink: 0;
          flex-wrap: wrap;
        }
      `}</style>
    </div>
  );
}
