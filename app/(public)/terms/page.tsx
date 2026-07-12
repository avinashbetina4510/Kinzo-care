import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | KinZo Care",
};

export default function TermsPage() {
  return (
    <div className="pt-[72px] sm:pt-[112px]">
      <div className="bg-kinzo-navy py-16">
        <div className="container-kinzo px-4 sm:px-6 lg:px-8 text-center">
          <span className="section-label">Legal</span>
          <h1 className="text-3xl sm:text-4xl font-bold text-white">Terms of Service</h1>
          <p className="text-white/50 text-sm mt-3">Last updated: June 2026</p>
        </div>
      </div>

      <div className="container-kinzo px-4 sm:px-6 lg:px-8 py-16 max-w-3xl">
        <div className="text-kinzo-dark space-y-8">

          <p className="text-kinzo-muted leading-relaxed">
            By booking or using KinZo Care&apos;s services, you agree to the following terms. Please read them
            carefully. If you have questions, call us before booking. We are happy to explain anything.
          </p>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Nature of Service</h2>
            <p className="text-kinzo-muted leading-relaxed">
              KinZo Care is a patient accompaniment service. Our Health Connectors accompany patients to and
              from hospital appointments and assist with hospital navigation, queue management, and real-time
              family updates. We do not provide medical advice, administer medication, make clinical decisions,
              or act as a substitute for medical professionals. KinZo Care is not a healthcare provider,
              medical service, or emergency response service.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Booking</h2>
            <ul className="text-kinzo-muted space-y-2 list-disc pl-5">
              <li>Bookings must be made at least 24 hours in advance wherever possible.</li>
              <li>A booking is confirmed only after you receive confirmation from our team via call or WhatsApp.</li>
              <li>Please provide accurate patient details, hospital name, and appointment time at the time of booking.</li>
              <li>We reserve the right to decline a booking if a suitable connector is not available in your area.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Cancellation</h2>
            <ul className="text-kinzo-muted space-y-2 list-disc pl-5">
              <li>Cancellations made more than 12 hours before the appointment will not be charged.</li>
              <li>Cancellations made within 12 hours may be subject to a cancellation fee.</li>
              <li>No-shows (where the patient is not available at the pickup point without prior notice) will be charged in full.</li>
              <li>KinZo Care may cancel a booking in exceptional circumstances. In such cases, a full refund will be provided and we will do our best to arrange an alternative.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Responsibilities</h2>
            <p className="text-kinzo-muted leading-relaxed mb-3">
              KinZo Care and its Health Connectors will:
            </p>
            <ul className="text-kinzo-muted space-y-2 list-disc pl-5 mb-4">
              <li>Arrive on time at the agreed pickup point</li>
              <li>Stay with the patient for the duration of the hospital visit</li>
              <li>Send regular updates to the family contact via WhatsApp</li>
              <li>Treat every patient with dignity, patience, and respect</li>
            </ul>
            <p className="text-kinzo-muted leading-relaxed">
              KinZo Care is not liable for delays caused by traffic, hospital queues, or circumstances outside
              our control. Our connectors are companions and assistants. They cannot make medical decisions
              on behalf of the patient.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Privacy</h2>
            <p className="text-kinzo-muted leading-relaxed">
              Your personal information is handled in accordance with our{" "}
              <a href="/privacy" className="text-kinzo-teal font-medium hover:underline">Privacy Policy</a>.
              We do not share patient or family information with third parties.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-kinzo-navy mb-3">Contact</h2>
            <p className="text-kinzo-muted leading-relaxed">
              For questions about these terms, write to us at{" "}
              <a href="mailto:care@healthconnectors.in" className="text-kinzo-teal font-medium hover:underline">
                care@healthconnectors.in
              </a>{" "}
              or call{" "}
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
