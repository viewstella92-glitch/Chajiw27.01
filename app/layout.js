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
  themeColor: "#176B68",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&family=Noto+Serif+Thai:wght@500;600;700&family=Noto+Sans+Thai:wght@400;500;600&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
