package com.holdon.live

import android.content.Intent
import android.os.Build
import android.telecom.Call
import android.telecom.CallScreeningService

class HoldOnCallScreeningService : CallScreeningService() {

    companion object {
        const val ACTION_INCOMING_CALL = "com.holdon.live.ACTION_INCOMING_CALL"
    }

    override fun onScreenCall(callDetails: Call.Details) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            if (callDetails.callDirection != Call.Details.DIRECTION_INCOMING) {
                respondToCall(callDetails, CallResponse.Builder().build())
                return
            }
        }

        val rawNumber = callDetails.handle?.schemeSpecificPart ?: ""
        val result = CallerReputationEngine.evaluateWithContext(this, rawNumber)

        IncomingCallNotificationHelper.showIncomingCallAlert(this, result)

        val broadcast = Intent(ACTION_INCOMING_CALL).apply {
            setPackage(packageName)
            putExtra(IncomingCallNotificationHelper.EXTRA_INCOMING_NUMBER, rawNumber)
        }
        sendBroadcast(broadcast)

        respondToCall(callDetails, CallResponse.Builder().build())
    }
}
