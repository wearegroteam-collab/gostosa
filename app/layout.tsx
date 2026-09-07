import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://gostosa-cosmetics.groovy-gleam-7498.chatgpt.site'),
  title: 'Gostosa Cosmetics | Feel Gostosa',
  description: 'Maquillaje y skincare seleccionados para ti. Elige tus favoritos y pide fácilmente por WhatsApp.',
  openGraph: {
    title: 'Gostosa Cosmetics | Feel Gostosa',
    description: 'Maquillaje y skincare seleccionados para ti. Elige tus favoritos y pide fácilmente por WhatsApp.',
    images: [{ url: '/og.png', width: 1792, height: 1024, alt: 'Gostosa Cosmetics — Feel Gostosa.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gostosa Cosmetics | Feel Gostosa',
    description: 'Maquillaje y skincare seleccionados para ti. Elige tus favoritos y pide fácilmente por WhatsApp.',
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
