import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "一手信源仪表盘",
  description: "多方向实时一手新闻聚合，提炼核心观点，提供信源链接。",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1A73E8" },
    { media: "(prefers-color-scheme: dark)", color: "#1f1f1f" },
  ],
};

export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet" />
        <script
          type="importmap"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              imports: {
                "@material/web/": "https://esm.run/@material/web/",
              },
            }),
          }}
        />
        <script type="module" src="https://esm.run/@material/web/all.js" async></script>
      </head>
      <body>{children}</body>
    </html>
  );
}
