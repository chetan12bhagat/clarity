import type { Metadata, Viewport } from "next";
import { DM_Sans, JetBrains_Mono, Playfair_Display } from "next/font/google";
import { PreferencesProvider } from "@/components/preferences-provider";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dmsans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Clarity | AIHER Wardha study companion",
    template: "%s | Clarity — AIHER Wardha",
  },
  description:
    "Previous year papers, syllabus and practicals for every medical and engineering programme at AIHER, in one calm place.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "Clarity | AIHER Wardha study companion",
    description:
      "Previous year papers, syllabus and practicals for every medical and engineering programme at AIHER, in one calm place.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Clarity | AIHER Wardha study companion",
    description:
      "Previous year papers, syllabus and practicals for every medical and engineering programme at AIHER, in one calm place.",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Clarity",
  },
};

export const viewport: Viewport = {
  themeColor: "#faf7f2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${playfair.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("clarity-low-data")==="true"){document.documentElement.dataset.lowData="true";}}catch(e){}`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-bg text-text">
        <a
          href="#main-content"
          className="visually-hidden fixed left-4 top-4 z-50 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-text shadow-clarity"
        >
          Skip to main content
        </a>
        <PreferencesProvider>{children}</PreferencesProvider>
      </body>
    </html>
  );
}
