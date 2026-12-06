package com.afterlight.runner;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String BOOT_LOG = "Afterlight boot: ";
    private final Handler handler = new Handler(Looper.getMainLooper());
    private AssetServer assets;
    private WebView game;
    private AlertDialog diagnostic;
    private String stage = "Opening the game page";
    private final Runnable bootTimeout = () -> showDiagnostic("Startup stalled at: " + stage);

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        try {
            assets = new AssetServer(getApplicationInfo().sourceDir);
        } catch (IOException error) {
            Log.e("Afterlight", "Could not start local asset server", error);
            showDiagnostic("Could not open the packaged game: " + error.getMessage());
            return;
        }
        WebView.setWebContentsDebuggingEnabled(true);
        createGameView();
    }

    private void createGameView() {
        game = new WebView(this);
        game.setBackgroundColor(0xff111b2c);
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setDomStorageEnabled(true);
        game.getSettings().setAllowFileAccess(false);
        game.getSettings().setAllowContentAccess(false);
        game.getSettings().setMediaPlaybackRequiresUserGesture(true);
        game.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                String text = message.message();
                if (text.startsWith(BOOT_LOG)) {
                    stage = text.substring(BOOT_LOG.length());
                    if (stage.equals("Ready")) {
                        handler.removeCallbacks(bootTimeout);
                        if (diagnostic != null) diagnostic.dismiss();
                    }
                }
                if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR)
                    Log.e("Afterlight", text + " (" + message.sourceId() + ":" + message.lineNumber() + ")");
                return true;
            }
        });
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !isLocal(request.getUrl());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (isLocal(request.getUrl())) return null;
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    handler.removeCallbacks(bootTimeout);
                    showDiagnostic("Could not open the game page: " + error.getDescription());
                }
            }

            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                setContentView(new FrameLayout(MainActivity.this));
                view.destroy();
                game = null;
                handler.removeCallbacks(bootTimeout);
                showDiagnostic("The Android WebView renderer stopped.");
                return true;
            }
        });
        setContentView(game);
        loadGame();
    }

    private void loadGame() {
        stage = "Opening the game page";
        handler.removeCallbacks(bootTimeout);
        handler.postDelayed(bootTimeout, 20000);
        game.loadUrl(AssetServer.ORIGIN + "/index.html");
    }

    private void showDiagnostic(String reason) {
        if (isFinishing() || isDestroyed()) return;
        if (diagnostic != null && diagnostic.isShowing()) return;
        PackageInfo webView = WebView.getCurrentWebViewPackage();
        String version = webView == null ? "unavailable" : webView.versionName;
        diagnostic = new AlertDialog.Builder(this)
                .setTitle("Afterlight startup")
                .setMessage(reason + "\nAndroid WebView: " + version)
                .setPositiveButton("Retry", (dialog, which) -> {
                    if (assets == null) recreate();
                    else if (game == null) createGameView();
                    else loadGame();
                })
                .setNegativeButton("Close", (dialog, which) -> finish())
                .show();
    }

    private static boolean isLocal(Uri url) {
        return "http".equals(url.getScheme()) && AssetServer.HOST.equals(url.getHost())
                && url.getPort() == AssetServer.PORT;
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override protected void onPause() {
        if (game != null) {
            game.evaluateJavascript("window.dispatchEvent(new Event('afterlight:pause'))", null);
            game.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    @Override protected void onDestroy() {
        handler.removeCallbacks(bootTimeout);
        if (diagnostic != null) diagnostic.dismiss();
        if (game != null) game.destroy();
        if (assets != null) {
            try { assets.close(); }
            catch (IOException error) { Log.w("Afterlight", "Could not close asset server", error); }
        }
        super.onDestroy();
    }
}
