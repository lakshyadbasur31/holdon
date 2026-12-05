package com.holdon.live

import android.Manifest
import android.annotation.SuppressLint
import android.app.role.RoleManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.speech.SpeechRecognizer
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var speechRecognizer: HoldOnSpeechRecognizer? = null

    private val roleLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        emitNativeEvent(JSONObject().apply { put("type", "permissions_updated") })
    }

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) {
        emitNativeEvent(JSONObject().apply { put("type", "permissions_updated") })
    }

    private val incomingCallReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val number = intent?.getStringExtra(IncomingCallNotificationHelper.EXTRA_INCOMING_NUMBER) ?: return
            handleIncomingNumberFromSystem(number, false)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        IncomingCallNotificationHelper.ensureChannels(this)

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            addJavascriptInterface(HoldOnAndroidBridge(this@MainActivity), "HoldOnNative")
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
                return request?.url?.let { assetLoader.shouldInterceptRequest(it) }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                handleLaunchIntent(intent)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest?) {
                request?.grant(request.resources)
            }
        }

        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")

        speechRecognizer = HoldOnSpeechRecognizer(
            context = this,
            onPartial = { text ->
                emitNativeEvent(JSONObject().apply {
                    put("type", "speech_partial")
                    put("text", text)
                })
            },
            onFinal = { text ->
                emitNativeEvent(JSONObject().apply {
                    put("type", "speech_final")
                    put("text", text)
                })
            },
            onError = { message, code ->
                emitNativeEvent(JSONObject().apply {
                    put("type", "speech_error")
                    put("message", message)
                    put("code", code)
                })
            }
        )
    }

    override fun onStart() {
        super.onStart()
        val filter = IntentFilter(HoldOnCallScreeningService.ACTION_INCOMING_CALL)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(incomingCallReceiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("UnspecifiedRegisterReceiverFlag")
            registerReceiver(incomingCallReceiver, filter)
        }
    }

    override fun onStop() {
        super.onStop()
        try {
            unregisterReceiver(incomingCallReceiver)
        } catch (_: Exception) {
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleLaunchIntent(intent)
    }

    override fun onDestroy() {
        stopNativeMonitoring()
        webView.destroy()
        super.onDestroy()
    }

    private fun handleLaunchIntent(launchIntent: Intent?) {
        if (launchIntent == null) return

        val incoming = launchIntent.getStringExtra(IncomingCallNotificationHelper.EXTRA_INCOMING_NUMBER)
        if (!incoming.isNullOrBlank()) {
            handleIncomingNumberFromSystem(incoming, false)
            launchIntent.removeExtra(IncomingCallNotificationHelper.EXTRA_INCOMING_NUMBER)
            return
        }

        if (launchIntent.action == Intent.ACTION_SEND) {
            val shared = launchIntent.getStringExtra(Intent.EXTRA_TEXT)
            if (!shared.isNullOrBlank()) {
                emitNativeEvent(JSONObject().apply {
                    put("type", "shared_text")
                    put("text", shared)
                })
                launchIntent.action = Intent.ACTION_MAIN
            }
        } else if (launchIntent.action == Intent.ACTION_VIEW) {
            val uri = launchIntent.dataString
            if (!uri.isNullOrBlank()) {
                emitNativeEvent(JSONObject().apply {
                    put("type", "shared_text")
                    put("text", uri)
                })
                launchIntent.action = Intent.ACTION_MAIN
            }
        }
    }

    fun handleIncomingNumberFromSystem(phoneNumber: String, showNotification: Boolean) {
        if (showNotification) {
            val result = CallerReputationEngine.evaluateWithContext(this, phoneNumber)
            IncomingCallNotificationHelper.showIncomingCallAlert(this, result)
        }
        emitNativeEvent(JSONObject().apply {
            put("type", "incoming_call")
            put("number", phoneNumber)
        })
    }

    fun startNativeMonitoring(langCode: String) {
        if (!hasMicPermission()) {
            promptCorePermissions()
            emitNativeEvent(JSONObject().apply {
                put("type", "speech_error")
                put("message", "Microphone permission is required for speakerphone monitoring.")
            })
            return
        }

        val serviceIntent = Intent(this, MonitoringForegroundService::class.java)
        ContextCompat.startForegroundService(this, serviceIntent)
        speechRecognizer?.start(langCode)
    }

    fun stopNativeMonitoring() {
        speechRecognizer?.stop()
        val stopIntent = Intent(this, MonitoringForegroundService::class.java).apply {
            action = MonitoringForegroundService.ACTION_STOP
        }
        startService(stopIntent)
    }

    fun printWebViewAsPdf(title: String) {
        val printManager = getSystemService(Context.PRINT_SERVICE) as PrintManager
        val adapter = webView.createPrintDocumentAdapter(title)
        printManager.print(title, adapter, PrintAttributes.Builder().build())
    }

    fun promptCallScreeningRole() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING)) {
                if (!roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)) {
                    roleLauncher.launch(roleManager.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING))
                }
            }
        }
    }

    fun promptCorePermissions() {
        val perms = mutableListOf(
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.READ_CONTACTS,
            Manifest.permission.CAMERA
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        permissionLauncher.launch(perms.toTypedArray())
    }

    fun hasContactsPermission(): Boolean =
        ContextCompat.checkSelfPermission(this, Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED

    private fun hasMicPermission(): Boolean =
        ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    private fun hasNotifPermission(): Boolean =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }

    private fun isCallScreeningRoleHeld(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return false
        val roleManager = getSystemService(RoleManager::class.java) ?: return false
        return roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)
    }

    fun buildCapabilitiesJson(): String {
        return JSONObject().apply {
            put("isAndroid", true)
            put("callScreeningSupported", Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
            put("callScreeningRoleHeld", isCallScreeningRoleHeld())
            put("contactsPermission", if (hasContactsPermission()) "granted" else "denied")
            put("micPermission", if (hasMicPermission()) "granted" else "denied")
            put("notificationsPermission", if (hasNotifPermission()) "granted" else "denied")
            put("speechRecognizerAvailable", SpeechRecognizer.isRecognitionAvailable(this@MainActivity))
        }.toString()
    }

    private fun emitNativeEvent(payload: JSONObject) {
        val js = "window.__onHoldOnNativeEvent && window.__onHoldOnNativeEvent(${payload});"
        webView.post {
            webView.evaluateJavascript(js, null)
        }
    }
}
