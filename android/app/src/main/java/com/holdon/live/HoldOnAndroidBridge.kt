package com.holdon.live

import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject

class HoldOnAndroidBridge(private val activity: MainActivity) {

    @JavascriptInterface
    fun getCapabilitiesJson(): String = activity.buildCapabilitiesJson()

    @JavascriptInterface
    fun requestCallScreeningRole() {
        activity.runOnUiThread { activity.promptCallScreeningRole() }
    }

    @JavascriptInterface
    fun requestCorePermissions() {
        activity.runOnUiThread { activity.promptCorePermissions() }
    }

    @JavascriptInterface
    fun getContactsJson(): String {
        val list = JSONArray()
        if (!activity.hasContactsPermission()) return list.toString()

        try {
            activity.contentResolver.query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                arrayOf(
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                    ContactsContract.CommonDataKinds.Phone.NUMBER
                ),
                null,
                null,
                null
            )?.use { cursor ->
                var count = 0
                while (cursor.moveToNext() && count < 500) {
                    val name = cursor.getString(0) ?: continue
                    val phone = cursor.getString(1) ?: continue
                    list.put(JSONObject().apply {
                        put("name", name)
                        put("phone", phone)
                        put("relation", "Device Contact")
                    })
                    count++
                }
            }
        } catch (_: Exception) {
        }
        return list.toString()
    }

    @JavascriptInterface
    fun syncCallerRulesJson(rulesJson: String) {
        CallerReputationEngine.saveSyncedRulesJson(activity, rulesJson)
    }

    @JavascriptInterface
    fun startSpeakerphoneMonitoring(langCode: String) {
        activity.runOnUiThread { activity.startNativeMonitoring(langCode) }
    }

    @JavascriptInterface
    fun stopSpeakerphoneMonitoring() {
        activity.runOnUiThread { activity.stopNativeMonitoring() }
    }

    @JavascriptInterface
    fun simulateIncomingCall(phoneNumber: String) {
        activity.runOnUiThread { activity.handleIncomingNumberFromSystem(phoneNumber, true) }
    }

    @JavascriptInterface
    fun printCurrentPageAsPdf(title: String) {
        activity.runOnUiThread { activity.printWebViewAsPdf(title) }
    }

    @JavascriptInterface
    fun dialNumber(number: String) {
        activity.runOnUiThread {
            val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$number"))
            activity.startActivity(intent)
        }
    }

    @JavascriptInterface
    fun sharePlainText(title: String, text: String) {
        activity.runOnUiThread {
            val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, title)
                putExtra(Intent.EXTRA_TEXT, text)
            }
            activity.startActivity(Intent.createChooser(shareIntent, title))
        }
    }
}
