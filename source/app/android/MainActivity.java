package com.pocketchess.offline;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOME = "https://pocket.local/index.html";
    private WebView board;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        board = new WebView(this);
        board.setBackgroundColor(0xff171b16);
        board.getSettings().setJavaScriptEnabled(true);
        board.getSettings().setDomStorageEnabled(true);
        board.getSettings().setAllowFileAccess(false);
        board.getSettings().setAllowContentAccess(false);
        board.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !HOME.equals(url);
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                try {
                    if (HOME.equals(url))
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("index.html"));
                } catch (IOException error) {
                    return new WebResourceResponse("text/plain", "UTF-8", 500, "Missing board",
                            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
                }
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Offline",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            board.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(
                        android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        setContentView(board);
        board.loadUrl(HOME);
    }

    @Override protected void onDestroy() {
        if (board != null)
            board.destroy();
        super.onDestroy();
    }
}
