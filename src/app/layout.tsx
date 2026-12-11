import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Playfair_Display,
  Poppins,
  Source_Code_Pro,
} from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const poppins = Poppins({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const sourceCodePro = Source_Code_Pro({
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
    statusBarStyle: "default",
    title: "MR. WICK OS",
  },
};

export const viewport: Viewport = {
  themeColor: "#083A18",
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
      className={`${bricolage.variable} ${poppins.variable} ${playfair.variable} ${sourceCodePro.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F4EE] text-[#16211A] font-sans flex flex-col selection:bg-[#083A18] selection:text-[#F6F4EE]">
        {children}
      </body>
    </html>
  );
}
