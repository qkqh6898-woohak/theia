package app.theia.game;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/** Opens the public game full screen. Saves live in the WebView's own storage for the game's address. */
public final class MainActivity extends Activity {
    private static final String HOST = "theia.qkqh6898.workers.dev";
    private static final String HOME = "https://" + HOST + "/";
    private static final int PICK_FILE = 41;

    private WebView web;
    private ValueCallback<Uri[]> filePick;
    private long backAt;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(6, 9, 18));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // the game keeps its save in localStorage
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100); // the layout is drawn to the pixel: ignore the system font scale
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false); // a link that asks for a new window arrives in shouldOverrideUrlLoading
        s.setAllowFileAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " TheiaApp/1.0");

        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener((url, agent, disposition, type, length) -> outside(Uri.parse(url)));

        if (saved == null || web.restoreState(saved) == null) web.loadUrl(HOME);
        immersive();
    }

    /** Hides the status and navigation bars; a swipe from the edge shows them for a moment. */
    private void immersive() {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            Bars30.hide(window);
        } else {
            window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Kept apart so that older Android versions never load the classes it names. */
    private static final class Bars30 {
        static void hide(Window window) {
            WindowInsetsController bars = window.getInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) immersive();
    }

    /** Anything that is not the game (the release download, a link) opens in the phone's browser. */
    private void outside(Uri address) {
        String scheme = address.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, address).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_SHORT).show();
        }
    }

    private void offline() {
        String page = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'>"
                + "<body style='margin:0;height:100vh;display:grid;place-items:center;background:#0b1224;color:#f1e6c8;"
                + "font:16px sans-serif;text-align:center'><div><p>" + TextUtils.htmlEncode(getString(R.string.offline)) + "</p>"
                + "<button onclick=\"location.replace('" + HOME + "')\" style='font:inherit;min-height:44px;padding:10px 28px;"
                + "border:1px solid #c9a55a;background:#1b2747;color:#f1e6c8'>" + TextUtils.htmlEncode(getString(R.string.retry))
                + "</button></div>";
        web.loadDataWithBaseURL(null, page, "text/html", "UTF-8", null);
    }

    private final class Pages extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri address = request.getUrl();
            if (HOST.equals(address.getHost())) return false;
            outside(address);
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) view.post(MainActivity.this::offline);
        }
    }

    private final class Chrome extends WebChromeClient {
        /** The card workshop lets the player pick a picture from the phone. */
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (filePick != null) filePick.onReceiveValue(null);
            filePick = callback;
            try {
                startActivityForResult(params.createIntent(), PICK_FILE);
            } catch (ActivityNotFoundException e) {
                filePick = null;
                callback.onReceiveValue(null);
            }
            return true;
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_FILE || filePick == null) return;
        filePick.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        filePick = null;
    }

    @Override
    public void onBackPressed() {
        long now = System.currentTimeMillis();
        if (now - backAt < 2000) {
            super.onBackPressed();
            return;
        }
        backAt = now;
        Toast.makeText(this, R.string.back_again, Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
        immersive();
    }

    @Override
    protected void onPause() {
        web.onPause();
        web.pauseTimers();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (filePick != null) {
            filePick.onReceiveValue(null);
            filePick = null;
        }
        web.destroy();
        super.onDestroy();
    }
}
