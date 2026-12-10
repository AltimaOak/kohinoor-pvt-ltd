import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Outfit } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BackgroundGlow from "@/components/BackgroundGlow";
import SmoothScroll from "@/components/SmoothScroll";
import SitePreloader from "@/components/SitePreloader";

// Load Google Fonts for premium typography
const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
});

// Premium SEO Metadata
export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "KOHINOOR CITY OFFICE TOWERS INDUSTRIAL ESTATE & PREMISES CO-OP SOCIETY LTD. COMMERCIAL - II",
  description:
    "Welcome to KOHINOOR CITY OFFICE TOWERS INDUSTRIAL ESTATE & PREMISES CO-OP SOCIETY LTD. COMMERCIAL - II, a premier commercial destination offering state-of-the-art workspaces and facilities.",
  keywords: [
    "Kohinoor City",
    "Kohinoor City Office Towers",
    "Industrial Estate",
    "Premises Co-Op Society Ltd",
    "Commercial II",
  ],
  authors: [{ name: "KOHINOOR CITY" }],
  robots: "index, follow",
  openGraph: {
    title: "KOHINOOR CITY OFFICE TOWERS INDUSTRIAL ESTATE & PREMISES CO-OP SOCIETY LTD. COMMERCIAL - II",
    description:
      "Explore KOHINOOR CITY OFFICE TOWERS INDUSTRIAL ESTATE & PREMISES CO-OP SOCIETY LTD. COMMERCIAL - II. Premium commercial and corporate office spaces designed for modern business operations.",
    type: "website",
    locale: "en_US",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${outfit.variable} antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var ignoreExtensionErrors = function(e) {
                  var isExtension = false;
                  if (e && e.error && e.error.stack && e.error.stack.includes('chrome-extension://')) {
                    isExtension = true;
                  }
                  if (e && e.filename && e.filename.includes('chrome-extension://')) {
                    isExtension = true;
                  }
                  if (e && e.message && (e.message.includes('MetaMask') || e.message.includes('Failed to connect to MetaMask'))) {
                    isExtension = true;
                  }
                  if (isExtension) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                };
                var ignorePromiseRejections = function(e) {
                  var isExtension = false;
                  if (e && e.reason) {
                    var reasonStr = '';
                    if (e.reason.stack) {
                      reasonStr = e.reason.stack;
                    } else if (e.reason.message) {
                      reasonStr = e.reason.message;
                    } else {
                      try {
                        reasonStr = JSON.stringify(e.reason);
                      } catch(err) {}
                    }
                    if (reasonStr && (reasonStr.includes('chrome-extension://') || reasonStr.includes('MetaMask') || reasonStr.includes('Failed to connect to MetaMask'))) {
                      isExtension = true;
                    }
                  }
                  if (isExtension) {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                  }
                };
                window.addEventListener('error', ignoreExtensionErrors, true);
                window.addEventListener('unhandledrejection', ignorePromiseRejections, true);
              })();
            `
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col font-sans bg-slate-50 text-navy-900 selection:bg-sky-500/20 selection:text-sky-900">
        <SitePreloader />
        <SmoothScroll>
          {/* Ambient scrolling glowing backdrops */}
          <BackgroundGlow />

          {/* Global Navigation */}
          <Navbar />

          {/* Main Content Area */}
          <main className="flex-grow pt-[72px] md:pt-[76px]">
            {children}
          </main>

          {/* Global Footer */}
          <Footer />
        </SmoothScroll>
      </body>
    </html>
  );
}
