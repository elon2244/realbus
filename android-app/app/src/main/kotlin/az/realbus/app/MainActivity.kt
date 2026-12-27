package az.realbus.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding

class MainActivity : ComponentActivity() {

  private lateinit var webView: WebView

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    // Sistem barlarının (status bar + aşağı naviqasiya düymələri) WebView-in üstünü örtməməsi üçün
    WindowCompat.setDecorFitsSystemWindows(window, false)
    window.statusBarColor = Color.parseColor("#0D1117")
    window.navigationBarColor = Color.parseColor("#0D1117")

    val rootContainer = FrameLayout(this).apply {
      setBackgroundColor(Color.parseColor("#0D1117"))
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
    }

    // Həm status bar, həm aşağı naviqasiya barı, həm də klaviatura (IME) açılarkən real padding tətbiq et
    ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
      val bars = windowInsets.getInsets(
        WindowInsetsCompat.Type.systemBars() or
          WindowInsetsCompat.Type.displayCutout() or
          WindowInsetsCompat.Type.ime()
      )
      view.updatePadding(
        left = bars.left,
        top = bars.top,
        right = bars.right,
        bottom = bars.bottom
      )
      WindowInsetsCompat.CONSUMED
    }

    webView = WebView(this).apply {
      layoutParams = FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.parseColor("#0D1117"))
      isFocusable = true
      isFocusableInTouchMode = true

      settings.apply {
        javaScriptEnabled = true
        domStorageEnabled = true
        databaseEnabled = true
        allowFileAccess = true
        allowContentAccess = true
        allowUniversalAccessFromFileURLs = true
        mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        cacheMode = WebSettings.LOAD_DEFAULT
        userAgentString = "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36 RealBus/1.1"
        setSupportMultipleWindows(true)
      }

      webViewClient = object : WebViewClient() {
        override fun shouldOverrideUrlLoading(
          view: WebView?,
          request: WebResourceRequest?
        ): Boolean {
          val url = request?.url ?: return false
          return handleExternalNavigation(url)
        }
      }

      webChromeClient = object : WebChromeClient() {
        override fun onCreateWindow(
          view: WebView?,
          isDialog: Boolean,
          isUserGesture: Boolean,
          resultMsg: android.os.Message?
        ): Boolean {
          val hitResult = view?.hitTestResult
          val data = hitResult?.extra
          if (!data.isNullOrEmpty()) {
            handleExternalNavigation(Uri.parse(data))
            return false
          }

          val newWebView = WebView(this@MainActivity)
          newWebView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
              v: WebView?,
              req: WebResourceRequest?
            ): Boolean {
              req?.url?.let { handleExternalNavigation(it) }
              return true
            }
          }
          val transport = resultMsg?.obj as? WebView.WebViewTransport
          transport?.webView = newWebView
          resultMsg?.sendToTarget()
          return true
        }
      }
    }

    rootContainer.addView(webView)
    setContentView(rootContainer)
    webView.loadUrl("file:///android_asset/index.html")

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          if (webView.canGoBack()) {
            webView.goBack()
          } else {
            isEnabled = false
            onBackPressedDispatcher.onBackPressed()
          }
        }
      }
    )
  }

  private fun handleExternalNavigation(uri: Uri): Boolean {
    val scheme = uri.scheme?.lowercase() ?: return false
    if (scheme == "file") return false

    val host = uri.host?.lowercase().orEmpty()
    val isMaps = host.contains("google.com") || host.contains("maps.app.goo.gl")
    val isWaze = host.contains("waze.com") || scheme == "waze"

    if (isMaps || isWaze || scheme == "geo" || scheme == "intent") {
      try {
        val intent = Intent(Intent.ACTION_VIEW, uri).apply {
          if (isMaps) setPackage("com.google.android.apps.maps")
          if (isWaze) setPackage("com.waze")
        }
        startActivity(intent)
        return true
      } catch (_: ActivityNotFoundException) {
        return try {
          startActivity(Intent(Intent.ACTION_VIEW, uri))
          true
        } catch (_: Exception) {
          true
        }
      }
    }

    return try {
      startActivity(Intent(Intent.ACTION_VIEW, uri))
      true
    } catch (_: Exception) {
      true
    }
  }

  override fun onDestroy() {
    webView.destroy()
    super.onDestroy()
  }
}
