package io.github.monkrbor.bouclevideo;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.widget.FrameLayout;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Ouvre m.youtube.com et y ajoute le panneau Boucle Vidéo (logic.js + boucle.js, les mêmes fichiers que le favori).
 * Sur youtube.com, la vidéo accepte jusqu'à x16 : le panneau va donc jusqu'à x8, ce que le lecteur intégrable (x2) ne permet pas.
 */
public class MainActivity extends Activity {

    private static final String HOME = "https://m.youtube.com/";
    private static final Pattern URL = Pattern.compile("https?://\\S+");

    private FrameLayout root;
    private WebView web;
    private String panel;
    private View fullscreenView;
    private WebChromeClient.CustomViewCallback fullscreenCallback;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        panel = "(() => { if (window.__boucle || !document.body) return;\nwindow.BOUCLE_APP = true;\n"
                + asset("logic.js") + "\n" + asset("boucle.js") + "\n})();";

        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // A, B, vitesse et notes (localStorage de youtube.com)
        s.setMediaPlaybackRequiresUserGesture(false);
        // La page de consentement aux cookies (Europe) passe par google.com : sans ça, elle peut revenir en boucle.
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return openOutside(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                addPanel();
            }

            // YouTube change de page sans recharger (pushState) : le panneau est remis si besoin.
            @Override
            public void doUpdateVisitedHistory(WebView view, String url, boolean isReload) {
                addPanel();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullscreenView != null) { callback.onCustomViewHidden(); return; }
                fullscreenView = view;
                fullscreenCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.GONE);
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
            }

            @Override
            public void onHideCustomView() {
                exitFullscreen();
            }
        });

        if (saved != null) web.restoreState(saved);
        else open(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        open(intent);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (fullscreenView != null) exitFullscreen();
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Lien partagé depuis l'appli YouTube (ou ailleurs) : on l'ouvre ; sinon, l'accueil de YouTube. */
    private void open(Intent intent) {
        String url = null;
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            Matcher m = URL.matcher(text == null ? "" : text);
            if (m.find() && isYouTube(Uri.parse(m.group()))) url = m.group();
        }
        web.loadUrl(url != null ? url : HOME);
    }

    private void addPanel() {
        web.evaluateJavascript(panel, null);
    }

    /** YouTube (et ses pages de connexion ou de consentement) reste dans l'appli ; le reste s'ouvre dans le navigateur. */
    private boolean openOutside(Uri uri) {
        String scheme = uri.getScheme();
        if (("https".equals(scheme) || "http".equals(scheme)) && (isYouTube(uri) || isGoogle(uri))) return false;
        if ("https".equals(scheme) || "http".equals(scheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (ActivityNotFoundException ignored) {
                // aucun navigateur : on reste sur la page
            }
        }
        return true; // intent://, vnd.youtube:… (bannières « Ouvrir l'appli ») : ignorés
    }

    private static boolean isYouTube(Uri uri) {
        String host = uri.getHost();
        return host != null && (host.equals("youtu.be") || host.equals("youtube.com") || host.endsWith(".youtube.com"));
    }

    private static boolean isGoogle(Uri uri) {
        String host = uri.getHost();
        return host != null && (host.equals("google.com") || host.endsWith(".google.com"));
    }

    private void exitFullscreen() {
        if (fullscreenView == null) return;
        root.removeView(fullscreenView);
        fullscreenView = null;
        web.setVisibility(View.VISIBLE);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (fullscreenCallback != null) fullscreenCallback.onCustomViewHidden();
        fullscreenCallback = null;
    }

    private String asset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("Fichier manquant dans l'appli : " + name, e); // erreur de construction, pas d'usage
        }
    }
}
