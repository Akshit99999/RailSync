import './globals.css';
import './signal.css';
import './railcare.css';
import 'leaflet/dist/leaflet.css';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});
import { ThemeProvider } from '@/components/ThemeProvider';
import { AuthProvider } from '@/components/AuthProvider';
import { AppProvider } from '@/context/AppContext';
import Spatial3DEngine from '@/components/Spatial3DEngine';

export const metadata = {
  applicationName: 'RailSync',
  title: {
    default: 'RailSync — Indian train search and status',
    template: '%s · RailSync',
  },
  description: 'Search train routes, check running status, view station boards, and explore sample PNR and fare tools.',
  openGraph: {
    type: 'website',
    siteName: 'RailSync',
    title: 'RailSync — Indian train search and status',
    description: 'Passenger lookup tools and a sample railway operations desk for Indian Railways.',
  },
  twitter: {
    card: 'summary',
    title: 'RailSync — Indian train search and status',
    description: 'Passenger lookup tools and a sample railway operations desk for Indian Railways.',
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf9f6' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0f14' },
  ],
};

export default function RootLayout({ children }) {
  return (
  <html lang="en" suppressHydrationWarning className={`${jakarta.variable} ${mono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const urlTheme = new URLSearchParams(window.location.search).get('theme');
                  const stored = (urlTheme === 'light' || urlTheme === 'dark') ? urlTheme : localStorage.getItem('railsync_theme');
                  if (stored === 'light') {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                    document.documentElement.style.colorScheme = 'light';
                  } else if (stored === 'dark') {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                    document.documentElement.style.colorScheme = 'dark';
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                    document.documentElement.style.colorScheme = 'light';
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <AppProvider>
              <Spatial3DEngine />
              {children}
            </AppProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
