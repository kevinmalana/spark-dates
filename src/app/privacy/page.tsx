export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <div className="mb-10">
          <a href="/" className="text-rose-500 hover:text-rose-600 text-sm font-medium">← Back to SparkDates</a>
        </div>
        <article className="prose prose-gray max-w-none">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Privacy Policy</h1>
          <p className="text-gray-500 mb-8">Last updated: June 2026</p>

          <Section title="1. Information We Collect">
            <p className="font-medium text-gray-700 mb-2">Information you provide:</p>
            <ul className="list-disc pl-6 space-y-1 text-gray-600">
              <li><strong>Hosts:</strong> Email address and password (via Supabase Auth)</li>
              <li><strong>Participants:</strong> Name, age, gender, optional photo, optional bio</li>
              <li><strong>Match data:</strong> Your picks (Date/Friend/Pass) during events</li>
              <li><strong>Messages:</strong> Chat messages sent to matched participants</li>
              <li><strong>Feedback:</strong> Event ratings and comments</li>
            </ul>
          </Section>

          <Section title="2. How We Use Your Information">
            <ul className="list-disc pl-6 space-y-1 text-gray-600">
              <li>To provide and maintain the Service</li>
              <li>To facilitate speed dating events and matching</li>
              <li>To enable chat between mutual matches</li>
              <li>To send event-related notifications</li>
              <li>To improve the Service</li>
            </ul>
          </Section>

          <Section title="3. Information Sharing">
            <ul className="list-disc pl-6 space-y-1 text-gray-600">
              <li><strong>During events:</strong> Your name, age, and gender are visible to other participants</li>
              <li><strong>After events:</strong> Your name is shared with mutual matches for chat</li>
              <li><strong>With Hosts:</strong> Hosts can see participant lists and match results for their events</li>
              <li>We do not sell your personal information to third parties</li>
            </ul>
          </Section>

          <Section title="4. Data Storage">
            Your data is stored securely via Supabase (PostgreSQL). We implement industry-standard security measures to protect your information. However, no method of electronic transmission or storage is 100% secure.
          </Section>

          <Section title="5. Data Retention">
            <ul className="list-disc pl-6 space-y-1 text-gray-600">
              <li>Event data is retained for the duration of the Host&apos;s account</li>
              <li>Chat messages are retained until the associated event is deleted</li>
              <li>Participant data can be deleted upon request</li>
            </ul>
          </Section>

          <Section title="6. Your Rights">
            You have the right to:
            <ul className="list-disc pl-6 space-y-1 text-gray-600">
              <li>Access your personal data</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Opt out of non-essential communications</li>
            </ul>
          </Section>

          <Section title="7. Cookies">
            We use essential cookies to maintain your session and preferences. We do not use tracking cookies or advertising cookies.
          </Section>

          <Section title="8. Children&apos;s Privacy">
            The Service is not intended for users under 18 years of age. We do not knowingly collect personal information from children under 18.
          </Section>

          <Section title="9. Changes to This Policy">
            We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page with a revised &quot;Last updated&quot; date.
          </Section>

          <Section title="10. Contact">
            If you have questions about this Privacy Policy, contact us at support@sparkdates.app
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
