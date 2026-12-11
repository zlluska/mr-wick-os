import type { Metadata, Viewport } from "next";
import {
  JetBrains_Mono,
  Playfair_Display,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "MR. WICK OS | Alfaiataria e Gestao Executiva",
  description:
    "O classico resiste ao tempo. Controle de alfaiataria, cadeia de custodia, auditoria e impressao em 3 vias.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/brand/mr-wick-mark.png",
    apple: "/brand/mr-wick-mark.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MR. WICK OS",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0D0C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakarta.variable} ${playfair.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#0A0D0C] text-[#F4F6F4] font-sans flex flex-col selection:bg-[#C6F135] selection:text-[#0A0D0C]">
        {children}
      </body>
    </html>
  );
}
