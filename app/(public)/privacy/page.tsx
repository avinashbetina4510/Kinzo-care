import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | KinZo Care",
};

export default function PrivacyPage() {
  return (
    <div className="pt-[72px] sm:pt-[112px]">
      <div className="bg-kinzo-navy py-16">
        <div className="container-kinzo px-4 sm:px-6 lg:px-8 text-center">
          <span className="section-label">Legal</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Privacy Policy</h1>
          <p className="text-white/50 text-sm mt-3">Last updated: June 2026</p>
        </div>
      </div>

      <div className="container-kinzo px-4 sm:px-6 lg:px-8 py-16 max-w-3xl">
        <div className="prose prose-lg max-w-none text-kinzo-dark space-y-8">

          <p className="text-kinzo-muted leading-relaxed">
            KinZo Care (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) is committed to protecting the privacy of every patient, family
            member, and visitor who interacts with our service. This policy explains what information we collect,
            why we collect it, and how it is protected.
          </p>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Information We Collect</h2>
            <p className="text-kinzo-muted leading-relaxed mb-3">
              When you book a Health Connector or contact us, we collect:
            </p>
            <ul className="text-kinzo-muted space-y-2 list-disc pl-5">
              <li>Patient name, phone number, and hospital/appointment details</li>
              <li>Family contact name and phone number for live updates</li>
              <li>Location (pickup address and hospital location)</li>
              <li>Any notes or special instructions you provide</li>
            </ul>
            <p className="text-kinzo-muted leading-relaxed mt-3">
              We do not collect medical records, diagnosis information, or clinical data. Our connectors accompany
              patients. They do not document or store health information.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">How We Use Your Information</h2>
            <ul className="text-kinzo-muted space-y-2 list-disc pl-5">
              <li>To assign and dispatch the right Health Connector for your booking</li>
              <li>To send real-time WhatsApp updates to the family contact during the visit</li>
              <li>To follow up after the visit to ensure your satisfaction</li>
              <li>To improve our service quality and connector training</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Information Sharing</h2>
            <p className="text-kinzo-muted leading-relaxed">
              We do not sell, rent, or share your personal information with third parties for marketing purposes.
              Booking details are shared only with the assigned Health Connector for the purpose of completing
              your service. We may share information if required by law or to protect the safety of patients.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Data Retention</h2>
            <p className="text-kinzo-muted leading-relaxed">
              We retain booking and contact information for operational and quality-assurance purposes.
              You may request deletion of your data at any time by writing to us at the email below.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Security</h2>
            <p className="text-kinzo-muted leading-relaxed">
              All data is stored securely. Access to customer information is restricted to authorised
              KinZo Care staff only. We do not store payment card information.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Contact</h2>
            <p className="text-kinzo-muted leading-relaxed">
              For any privacy-related questions or data deletion requests, write to us at{" "}
              <a href="mailto:care@healthconnectors.in" className="text-kinzo-teal font-medium hover:underline">
                care@healthconnectors.in
              </a>{" "}
              or call us on{" "}
              <a href="tel:+919492062113" className="text-kinzo-teal font-medium hover:underline">
                +91 94920 62113
              </a>.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
