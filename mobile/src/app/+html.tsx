import React from "react";
import { ScrollViewStyleReset } from "expo-router/html";

// ============================================================
// HTML DO SITE (só na versão web; o app Android não usa este arquivo).
//
// Deixa o site pronto para o iPhone quando ele for publicado:
//   - viewport-fit=cover: ocupa a tela toda, inclusive atrás do notch; as telas
//     respeitam a área segura com o SafeAreaView (react-native-safe-area-context);
//   - apple-mobile-web-app-capable: aberto pela tela de início, vira tela cheia;
//   - theme-color: a cor da barra do navegador, igual ao cabeçalho (#07040F);
//   - apple-touch-icon: o ícone do GameStar na tela de início.
// Fica aqui (e não no app.json) para não mudar o fingerprint do APK.
// Hoje o site usa o modo "single" (padrão), que lê public/index.html (o mesmo conteúdo);
// este arquivo só vale se o app.json passar a usar "web": { "output": "static" }.
// ============================================================
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="GameStar" />
        <meta name="theme-color" content="#07040F" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* Tira a rolagem do <body>: cada tela rola sozinha, como no app */}
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: "body { background-color: #0B0718; }" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
