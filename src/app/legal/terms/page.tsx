// ===========================
// Terms of Service
// ===========================

import { generateMetadata } from '@/components/SEO';

export const metadata = generateMetadata({
  title: 'Terms of Service',
  description: 'Jay Jalaram Rentals Terms of Service — your agreement with us for using the rental management platform.',
  robots: { index: true, follow: true },
});

export default function TermsOfService() {
  const lastUpdated = 'December 12, 2024';
  const effectiveDate = 'December 12, 2024';

  return (
    <main className="legal-page" role="main">
      <div className="legal-container">
        <header className="legal-header">
          <h1>Terms of Service</h1>
          <p className="legal-meta">
            Effective: {effectiveDate} · Last updated: {lastUpdated}
          </p>
        </header>

        <nav className="legal-toc" aria-label="Table of contents">
          <h2>Contents</h2>
          <ol>
            <li><a href="#acceptance">1. Acceptance of Terms</a></li>
            <li><a href="#service-description">2. Service Description</a></li>
            <li><a href="#accounts">3. Accounts &amp; Registration</a></li>
            <li><a href="#acceptable-use">4. Acceptable Use</a></li>
            <li><a href="#intellectual-property">5. Intellectual Property</a></li>
            <li><a href="#data-privacy">6. Data &amp; Privacy</a></li>
            <li><a href="#fees-payment">7. Fees &amp; Payment</a></li>
            <li><a href="#disclaimers">8. Disclaimers &amp; Limitations</a></li>
            <li><a href="#termination">9. Termination</a></li>
            <li><a href="#governing-law">10. Governing Law</a></li>
            <li><a href="#changes">11. Changes to Terms</a></li>
            <li><a href="#contact">12. Contact Us</a></li>
          </ol>
        </nav>

        <article className="legal-content">
          <section id="acceptance">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing or using Jay Jalaram Rentals ("the Service", "we", "us", "our"), you agree to
              be bound by these Terms of Service ("Terms"). If you do not agree to all terms, do not use
              the Service.
            </p>
            <p>
              These Terms constitute a legally binding agreement between you and Jay Jalaram Rentals.
              We reserve the right to modify these Terms at any time. Continued use after changes
              constitutes acceptance.
            </p>
          </section>

          <section id="service-description">
            <h2>2. Service Description</h2>
            <p>
              Jay Jalaram Rentals is a cloud-based rental management platform for dish &amp; bowl
              rental businesses. The Service includes:
            </p>
            <ul>
              <li>Inventory management (stock tracking, pricing, low-stock alerts)</li>
              <li>Customer directory and history</li>
              <li>Order creation, tracking, and return inspection</li>
              <li>Billing, advance tracking, and settlement</li>
              <li>Reporting and analytics (revenue, top-rented items, monthly trends)</li>
              <li>Printable invoices and bills</li>
            </ul>
            <p>
              We continuously improve the Service. Features may be added, modified, or removed with
              reasonable notice.
            </p>
          </section>

          <section id="accounts">
            <h2>3. Accounts &amp; Registration</h2>
            <h3>3.1 Eligibility</h3>
            <p>You must be at least 18 years old and legally capable of entering contracts.</p>

            <h3>3.2 Account Security</h3>
            <ul>
              <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
              <li>You must notify us immediately of any unauthorized access.</li>
              <li>We are not liable for losses due to compromised credentials.</li>
            </ul>

            <h3>3.3 Account Termination</h3>
            <p>We may suspend or terminate accounts that violate these Terms, with or without notice.</p>
          </section>

          <section id="acceptable-use">
            <h2>4. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul>
              <li>Use the Service for illegal activities or in violation of laws</li>
              <li>Attempt to gain unauthorized access to systems or data</li>
              <li>Interfere with the Service's operation or security</li>
              <li>Transmit viruses, malware, or harmful code</li>
              <li>Scrape, crawl, or extract data without permission</li>
              <li>Impersonate others or misrepresent affiliation</li>
            </ul>
            <p>We reserve the right to investigate and take action against violations.</p>
          </section>

          <section id="intellectual-property">
            <h2>5. Intellectual Property</h2>
            <p>
              The Service, its original content, features, and functionality are owned by Jay Jalaram
              Rentals and are protected by copyright, trademark, and other intellectual property laws.
            </p>
            <p>
              Your data (customers, orders, inventory) remains yours. By using the Service, you grant
              us a limited license to process your data solely to provide the Service.
            </p>
          </section>

          <section id="data-privacy">
            <h2>6. Data &amp; Privacy</h2>
            <p>
              Your use of the Service is also governed by our <a href="/legal/privacy">Privacy Policy</a>.
              By using the Service, you consent to the collection and use of information as described
              therein.
            </p>
          </section>

          <section id="fees-payment">
            <h2>7. Fees &amp; Payment</h2>
            <p>
              The Service is currently provided free of charge during the beta period. We reserve the
              right to introduce subscription fees with at least 30 days' notice.
            </p>
            <p>
              Any future paid plans will be billed in advance. Refunds are at our discretion and
              subject to applicable law.
            </p>
          </section>

          <section id="disclaimers">
            <h2>8. Disclaimers &amp; Limitations of Liability</h2>
            <h3>8.1 No Warranty</h3>
            <p>
              THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND,
              EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE,
              NON-INFRINGEMENT, OR CONTINUOUS AVAILABILITY.
            </p>

            <h3>8.2 Limitation of Liability</h3>
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, JAY JALARAM RENTALS SHALL NOT BE LIABLE FOR
              ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS
              OF PROFITS, DATA, OR BUSINESS OPPORTUNITIES, ARISING FROM YOUR USE OF THE SERVICE.
            </p>
            <p>
              Our total liability shall not exceed the amount you paid us in the 12 months preceding
              the claim, or \u20B910,000, whichever is greater.
            </p>

            <h3>8.3 Indemnification</h3>
            <p>
              You agree to indemnify and hold us harmless from claims arising from your use of the
              Service, violation of these Terms, or infringement of third-party rights.
            </p>
          </section>

          <section id="termination">
            <h2>9. Termination</h2>
            <p>
              We may terminate or suspend your access immediately, without prior notice, for breach
              of these Terms. Upon termination, your right to use the Service ceases immediately.
              Provisions that should survive (e.g., intellectual property, disclaimers, liability)
              will survive termination.
            </p>
          </section>

          <section id="governing-law">
            <h2>10. Governing Law</h2>
            <p>
              These Terms are governed by the laws of India, without regard to conflict of law
              principles. Disputes shall be resolved in the courts of Ahmedabad, Gujarat.
            </p>
          </section>

          <section id="changes">
            <h2>11. Changes to Terms</h2>
            <p>
              We may update these Terms at any time. Material changes will be communicated via email
              or in-app notification at least 30 days before taking effect. Your continued use
              constitutes acceptance of the revised Terms.
            </p>
          </section>

          <section id="contact">
            <h2>11. Contact Us</h2>
            <p>Questions about these Terms? Contact us:</p>
            <address>
              <p><strong>Jay Jalaram Rentals</strong></p>
              <p>Ahmedabad, Gujarat, India</p>
              <p>Email: legal@jayjalaram.example.in</p>
              <p>Phone: +91-XXXXX-XXXXX</p>
            </address>
          </section>
        </article>

        <footer className="legal-footer">
          <p>&copy; {new Date().getFullYear()} Jay Jalaram Rentals. All rights reserved.</p>
          <p><a href="/legal/terms">Terms of Service</a> · <a href="/legal/privacy">Privacy Policy</a></p>
        </footer>
      </div>
    </main>
  );
}