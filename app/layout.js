export const metadata = {
  title: "Ahayo — แกะประโยคจีนกับจูจู",
  description: "แกะประโยคภาษาจีนทีละคำ รู้ความหมาย พินอิน และหน้าที่ของทุกคำ พร้อมจูจูช่วยทบทวน",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-64.png", type: "image/png", sizes: "64x64" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Ahayo — ทุกประโยคมีช่วงเวลา อ๋อ!",
    description: "พื้นที่เรียนภาษาจีนที่ช่วยแยกประโยค สะสมคำศัพท์ และทบทวนอย่างต่อเนื่อง",
    type: "website",
    locale: "th_TH",
    siteName: "Ahayo",
    images: [{ url: "/ahayo-popout.webp", width: 603, height: 640 }],
  },
  twitter: {
    card: "summary",
    images: ["/ahayo-popout.webp"],
    title: "Ahayo — ทุกประโยคมีช่วงเวลา อ๋อ!",
    description: "พื้นที่เรียนภาษาจีนที่ช่วยแยกประโยค สะสมคำศัพท์ และทบทวนอย่างต่อเนื่อง",
  },
};

export const viewport = {
  themeColor: "#F75876",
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
