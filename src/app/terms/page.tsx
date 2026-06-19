export default function TermsPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <div className="mb-10">
          <a href="/" className="text-rose-500 hover:text-rose-600 text-sm font-medium">← Back to SparkDates</a>
        </div>
        <article className="prose prose-gray max-w-none">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Terms of Service</h1>
          <p className="text-gray-500 mb-8">Last updated: June 2026</p>

          <Section title="1. Acceptance of Terms">
            By accessing or using SparkDates (the &quot;Service&quot;), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service.
          </Section>

          <Section title="2. Description of Service">
            SparkDates is a platform that enables event organizers (&quot;Hosts&quot;) to create and manage speed dating events. Attendees (&quot;Participants&quot;) can join events, interact with other participants, and view match results.
          </Section>

          <Section title="3. Eligibility">
            You must be at least 18 years old to use the Service. By using the Service, you represent and warrant that you are at least 18 years of age.
          </Section>

          <Section title="4. User Accounts">
            Hosts must create an account with a valid email address. You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account. You agree to notify us immediately of any unauthorized use.
          </Section>

          <Section title="5. Participant Data">
            Participants provide their name, age, and gender when joining an event. This information is shared with other participants during the event. By joining an event, you consent to this sharing. Participants may optionally upload a profile photo and bio.
          </Section>

          <Section title="6. Acceptable Use">
            You agree not to:
            <ul className="list-disc pl-6 mt-2 space-y-1 text-gray-600">
              <li>Use the Service for any unlawful purpose</li>
              <li>Harass, abuse, or harm other users</li>
              <li>Create fake profiles or impersonate others</li>
              <li>Attempt to gain unauthorized access to the Service</li>
              <li>Use automated systems to access the Service</li>
              <li>Upload malicious content or spam</li>
            </ul>
          </Section>

          <Section title="7. Host Responsibilities">
            Hosts are responsible for:
            <ul className="list-disc pl-6 mt-2 space-y-1 text-gray-600">
              <li>The conduct of their events</li>
              <li>Ensuring events comply with local laws</li>
              <li>Handling disputes between participants</li>
              <li>Any ticket fees or charges associated with their events</li>
            </ul>
          </Section>

          <Section title="8. Payments">
            If a Host charges for events, payment processing is handled by third-party providers (e.g., Stripe). SparkDates is not responsible for payment disputes between Hosts and Participants. Refund policies are set by individual Hosts.
          </Section>

          <Section title="9. Intellectual Property">
            The Service and its original content, features, and functionality are owned by SparkDates and are protected by international copyright, trademark, and other intellectual property laws.
          </Section>

          <Section title="10. Limitation of Liability">
            To the maximum extent permitted by law, SparkDates shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly, or any loss of data, use, goodwill, or other intangible losses.
          </Section>

          <Section title="11. Disclaimer">
            The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind, either express or implied. We do not warrant that the Service will be uninterrupted, secure, or error-free.
          </Section>

          <Section title="12. Termination">
            We may terminate or suspend your account and access to the Service immediately, without prior notice, for conduct that we determine, in our sole discretion, is harmful to other users or the Service.
          </Section>

          <Section title="13. Changes to Terms">
            We reserve the right to modify these Terms at any time. We will notify users of material changes by posting the updated Terms on this page with a revised &quot;Last updated&quot; date.
          </Section>

          <Section title="14. Contact">
            If you have questions about these Terms, contact us at support@sparkdates.app
          </Section>
        </article>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold text-gray-900 mb-3">{title}</h2>
      <div className="text-gray-600 leading-relaxed">{children}</div>
    </div>
  );
}
