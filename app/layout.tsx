import { GeistSans } from "geist/font/sans";
import "./globals.css";
export const metadata = {
  title: "Threadline",
  description: "A shared space for short posts and conversations.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={GeistSans.className} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `for(const node of [...document.head.childNodes]){if(node.nodeType===3&&!node.textContent.trim())node.remove()}try{document.documentElement.dataset.theme=localStorage.getItem("theme")||"light"}catch{}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
