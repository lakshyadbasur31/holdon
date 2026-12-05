package com.holdon.live

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat

object IncomingCallNotificationHelper {
    const val CHANNEL_CALLS = "holdon_incoming_calls"
    const val CHANNEL_MONITOR = "holdon_monitoring"
    const val EXTRA_INCOMING_NUMBER = "extra_incoming_number"

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val callsChannel = NotificationChannel(
            CHANNEL_CALLS,
            "Incoming Caller Intelligence",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Pre-answer caller risk classifications from HoldOn Live"
        }

        val monitorChannel = NotificationChannel(
            CHANNEL_MONITOR,
            "Speakerphone Monitoring",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Visible indicator while HoldOn Live speakerphone monitoring is active"
        }

        nm.createNotificationChannel(callsChannel)
        nm.createNotificationChannel(monitorChannel)
    }

    fun showIncomingCallAlert(context: Context, result: CallerReputationResult) {
        ensureChannels(context)
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        val tapIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(EXTRA_INCOMING_NUMBER, result.rawNumber.ifBlank { result.normalizedNumber })
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            101,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val numberLabel = result.normalizedNumber.ifBlank { "Unknown / Private Number" }
        val evidenceSummary = result.evidence.firstOrNull() ?: "Tap to open Call Shield."

        val notification = NotificationCompat.Builder(context, CHANNEL_CALLS)
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setContentTitle("${result.classification}: $numberLabel")
            .setContentText(evidenceSummary)
            .setStyle(NotificationCompat.BigTextStyle().bigText("$evidenceSummary\nCaller ID can be spoofed. Open Call Shield to monitor on speakerphone."))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        nm.notify(2001, notification)
    }
}
