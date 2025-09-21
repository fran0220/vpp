import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/components/providers/AuthProvider";
import { GlobalWebSocketProvider } from "@/contexts/GlobalWebSocketContext";
import ThemeProvider from "@/components/providers/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "浙江省电力交易辅助系统",
  description: "Power Trading Assistant System for Zhejiang Province",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {/* 跳过链接，提升键盘可达性 */}
        <a href="#main" className="skip-link sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-background-card focus:text-foreground focus:px-3 focus:py-2 focus:rounded focus:border focus:border-border">
          跳到主内容
        </a>
        <AuthProvider>
          <ThemeProvider>
            <GlobalWebSocketProvider>
              {/* 主内容区域，提供 landmark 与可聚焦目标 */}
              <main id="main" role="main" aria-label="主内容">
                {children}
              </main>
              {/* 读屏提示区域（Toast/状态） */}
              <div aria-live="polite" aria-atomic="true" className="sr-only" />
              {/* 页脚语义区域 */}
              <footer role="contentinfo" aria-label="页脚" className="sr-only" />
            </GlobalWebSocketProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
