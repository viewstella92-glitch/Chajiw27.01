export const metadata = {
  title: "Juzi — Chinese Learning",
  description: "เรียนภาษาจีนอย่างสนุก ฝึกคำศัพท์ พินอิน การฟัง และไวยากรณ์",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/juzi-logo.svg", type: "image/svg+xml" },
    ],
    apple: "/juzi-logo.svg",
  },
  openGraph: {
    title: "Juzi — เรียนภาษาจีนอย่างเป็นระบบ",
    description: "พื้นที่เรียนภาษาจีนที่ช่วยแยกประโยค สะสมคำศัพท์ และทบทวนอย่างต่อเนื่อง",
    type: "website",
    locale: "th_TH",
  },
  twitter: {
    card: "summary",
    title: "Juzi — เรียนภาษาจีนอย่างเป็นระบบ",
    description: "พื้นที่เรียนภาษาจีนที่ช่วยแยกประโยค สะสมคำศัพท์ และทบทวนอย่างต่อเนื่อง",
  },
};

export const viewport = {
  themeColor: "#F06B83",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Mali:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;600;700;900&display=swap"
        />
      </head>
      <body style={{ margin: 0, fontFamily: "'Noto Sans Thai', Inter, sans-serif" }}>{children}</body>
    </html>
  );
}
