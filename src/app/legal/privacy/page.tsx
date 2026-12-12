// ===========================
// Privacy Policy
// ===========================

import { generateMetadata } from '@/components/SEO';

export const metadata = generateMetadata({
  title: 'Privacy Policy',
  description: 'Jay Jalaram Rentals Privacy Policy — how we collect, use, and protect your data.',
  robots: { index: true, follow: true },
});

export default function PrivacyPolicy() {
  const lastUpdated = 'December 12, 2024';

  return (
    <main className="legal-page" role="main">
      <div className="legal-container">
        <header className="legal-header">
          <h1>Privacy Policy</h1>
          <p className="legal-meta">Last updated: {lastUpdated}</p>
        </header>

        <nav className="legal-toc" aria-label="Table of contents">
          <h2>Contents</h2>
          <ol>
            <li><a href="#introduction">1. Introduction</a></li>
            <li><a href="#data-collection">2. Data We Collect</a></li>
            <li><a href="#data-use">3. How We Use Your Data</a></li>
            <li><a href="#data-sharing">4. Data Sharing & Disclosure</a></li>
            <li><a href="#data-security">5. Data Security</a></li>
            <li><a href="#data-retention">6. Data Retention</a></li>
            <li><a href="#your-rights">7. Your Rights</a></li>
            <li><a href="#cookies">8. Cookies & Tracking</a></li>
            <li><a href="#contact">9. Contact Us</a></li>
          </ol>
        </nav>

        <article className="legal-content">
          <section id="introduction">
            <h2>1. Introduction</h2>
            <p>
              Welcome to Jay Jalaram Rentals ("we", "our", "us"). We are committed to protecting your
              personal information and your right to privacy. This Privacy Policy explains how we
              collect, use, disclose, and safeguard your information when you use our rental
              management application.
            </p>
            <p>
              Please read this privacy policy carefully. If you do not agree with the terms of this
              privacy policy, please do not access the application.
            </p>
          </section>

          <section id="data-collection">
            <h2>2. Data We Collect</h2>
            <h3>Personal Information</h3>
            <p>We collect personal information that you voluntarily provide to us when you:</p>
            <ul>
              <li>Create an account or sign in</li>
              <li>Add customer records (names, phone numbers, addresses)</li>
              <li>Create rental orders</li>
              <li>Contact us for support</li>
            </ul>
            <p>This may include:</p>
            <ul>
              <li>Name and contact information (email, phone number)</li>
              <li>Business address and delivery addresses</li>
              <li>Order and rental history</li>
            </ul>

            <h3>Usage Data</h3>
            <p>We automatically collect certain information when you access the application:</p>
            <ul>
              <li>IP address and browser type</li>
              <li>Pages visited and time spent</li>
              <li>Device information</li>
              <li>Authentication timestamps</li>
            </ul>
          </section>

          <section id="data-use">
            <h2>3. How We Use Your Data</h2>
            <p>We use the information we collect to:</p>
            <ul>
              <li>Provide, maintain, and improve the rental management service</li>
              <li>Process rental orders, track inventory, and manage customer records</li>
              <li>Send transactional notifications (order confirmations, reminders)</li>
              <li>Respond to support requests and communicate with you</li>
              <li>Monitor and analyze usage trends to improve the product</li>
              <li>Ensure security and prevent fraud</li>
              <li>Comply with legal obligations</li>
            </ul>
          </section>

          <section id="data-sharing">
            <h2>4. Data Sharing & Disclosure</h2>
            <p>We do not sell your personal information. We may share your data only in the following circumstances:</p>
            <ul>
              <li><strong>Service Providers:</strong> With third-party vendors who perform services on our behalf (e.g., hosting, analytics, email delivery), bound by confidentiality agreements.</li>
              <li><strong>Legal Requirements:</strong> When required by law, court order, or governmental regulation.</li>
              <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets, with notice.</li>
              <li><strong>With Your Consent:</strong> For any other purpose with your explicit permission.</li>
            </ul>
          </section>

          <section id="data-security">
            <h2>5. Data Security</h2>
            <p>We implement appropriate technical and organizational measures to protect your personal information:</p>
            <ul>
              <li>Encryption in transit (HTTPS/TLS) and at rest</li>
              <li>Secure authentication with HttpOnly, Secure, SameSite cookies</li>
              <li>Role-based access controls</li>
              <li>Regular security assessments and updates</li>
              <li>Input validation and sanitization to prevent injection attacks</li>
            </ul>
            <p>However, no method of transmission over the Internet or electronic storage is 100% secure.</p>
          </section>

          <section id="data-retention">
            <h2>6. Data Retention</h2>
            <p>We retain your personal information only for as long as necessary to fulfill the purposes outlined in this policy:</p>
            <ul>
              <li>Account and profile data: Retained while your account is active</li>
              <li>Order and transaction records: Retained for 7 years for legal/tax compliance</li>
              <li>Usage logs: Retained for 12 months for analytics and security</li>
              <li>Support communications: Retained for 3 years</li>
            </ul>
            <p>You may request deletion of your data at any time (see Your Rights below).</p>
          </section>

          <section id="your-rights">
            <h2>7. Your Rights</h2>
            <p>Depending on your jurisdiction, you may have the following rights:</p>
            <ul>
              <li><strong>Access:</strong> Request a copy of your personal data</li>
              <li><strong>Rectification:</strong> Correct inaccurate or incomplete data</li>
              <li><strong>Erasure:</strong> Request deletion of your data (subject to legal obligations)</li>
              <li><strong>Restriction:</strong> Limit processing of your data</li>
              <li><strong>Portability:</strong> Receive your data in a structured, machine-readable format</li>
              <li><strong>Objection:</strong> Object to processing for direct marketing or legitimate interests</li>
            </ul>
            <p>To exercise these rights, contact us at the details below.</p>
          </section>

          <section id="cookies">
            <h2>8. Cookies & Tracking</h2>
            <p>We use the following types of cookies:</p>
            <ul>
              <li><strong>Essential:</strong> Authentication, session management, security (cannot be disabled)</li>
              <li><strong>Preferences:</strong> Remember your settings (sidebar state, theme)</li>
              <li><strong>Analytics:</strong> Anonymous usage statistics to improve the product</li>
            </ul>
            <p>You can manage cookie preferences through your browser settings. Disabling essential cookies may break core functionality.</p>
          </section>

          <section id="contact">
            <h2>9. Contact Us</h2>
            <p>If you have questions about this Privacy Policy or our data practices, please contact us:</p>
            <address>
              <p><strong>Jay Jalaram Rentals</strong></p>
              <p>Ahmedabad, Gujarat, India</p>
              <p>Email: privacy@jayjalaram.example.in</p>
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