import "./globals.css";
import { Raleway } from "next/font/google";
import { Metadata } from 'next';
import { ToastProvider } from "@/components/ui/toast";
import { AstryxProvider } from "@/components/providers/AstryxProvider";
import { ASSETS } from "@/lib/assets";

const raleway =  ({
     subsets: ['latin'],
     weight: ['400', '700'],
     variable: '--font-raleway',
});

const description = "oktaamyid dashboard";

export const metadata: Metadata = {
     title: "oktaamyid~ | Dashboard",
     metadataBase: new URL("https://oktaa.my.id"),
     description: description,
     icons: {
          icon: ASSETS.ICON,
          apple: ASSETS.APPLE
     },
     authors: [{ name: "Firtiansyah Okta Resama", url: "https://hi.oktaa.my.id" }],
     keywords: [
          "Firtiansyah Okta Resama",
          "Firtiansyah Okta Website",
          "Firtiansyah",
          "Siapa Firtiansyah Okta Resama",
          "Tian Website",
          "Firtiansyah adalah",
          "Firtiansyah Okta Portfolio Website",
          "Firtiansyah Website",
          "Firtiansyah Okta",
          "CMS Firtiansyah Okta",
     ],
     openGraph: {
          type: "website",
          url: "https://oktaa.my.id",
          title: "oktaamyid~ | Dashboard",
          description: description,
          images: [
               {
                    url: ASSETS.OG_BANNER,
                    width: 1200,
                    height: 630,
                    alt: "oktaamyid~ Logo",
               },
          ],
     },
     twitter: {
          card: "summary_large_image",
          site: "@oktaa",
          title: "oktaamyid~ | Dashboard",
          description: description,
          images: [ASSETS.OG_BANNER],
     },
     other: {
          "google-adsense-account": "ca-pub-8320640493505504",
     }
};

export default function Layout({ children }: { children: React.ReactNode }) {
     return (
          <html lang="en">
               <body className={raleway.variable}>
                    <AstryxProvider>
                         <ToastProvider>
                              {children}
                         </ToastProvider>
                    </AstryxProvider>
               </body>
          </html>
     );
}