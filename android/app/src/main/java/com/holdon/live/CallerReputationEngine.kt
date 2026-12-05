package com.holdon.live

import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.ContactsContract
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

data class CallerReputationResult(
    val rawNumber: String,
    val normalizedNumber: String,
    val classification: String,
    val score: Int,
    val confidence: String,
    val evidence: List<String>
)

object CallerReputationEngine {
    const val CLASS_KNOWN_CONTACT = "Known Contact"
    const val CLASS_UNKNOWN_NUMBER = "Unknown Number"
    const val CLASS_POTENTIALLY_SUSPICIOUS = "Potentially Suspicious"
    const val CLASS_HIGH_RISK = "High-Risk Number"
    const val CLASS_VERIFIED_BUSINESS = "Verified Business"

    private const val PREFS_NAME = "holdon_native_caller_rules"
    private const val KEY_RULES_JSON = "rules_json"

    private val localKnownScamNumbers = mapOf(
        "+919999001122" to "Local Reference Scam DB: Simulated Digital Arrest Impersonator",
        "+918888776655" to "Local Reference Scam DB: Reported Fake KYC Caller",
        "+911409990001" to "Local Reference Scam DB: Reported Loan / Telemarketing Fraud"
    )

    private val verifiedHelplines = mapOf(
        "1930" to "National Cybercrime Helpline (India)",
        "112" to "Emergency Response Support System (India)",
        "100" to "Police Emergency Helpline"
    )

    fun normalizePhoneNumber(raw: String?): String {
        if (raw.isNullOrBlank()) return ""
        val trimmed = raw.trim()
        val hasPlus = trimmed.startsWith("+")
        val digits = trimmed.filter { it.isDigit() }
        if (digits.isEmpty()) return ""
        if (digits.length <= 5) return digits
        if (hasPlus) return "+$digits"
        if (digits.length == 10) return "+91$digits"
        if (digits.length == 12 && digits.startsWith("91")) return "+$digits"
        return "+$digits"
    }

    fun saveSyncedRulesJson(context: Context, jsonStr: String) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_RULES_JSON, jsonStr)
            .apply()
    }

    fun evaluatePure(
        rawNumber: String?,
        contactName: String?,
        rulesJson: String?
    ): CallerReputationResult {
        val norm = normalizePhoneNumber(rawNumber)
        if (norm.isEmpty()) {
            return CallerReputationResult(
                rawNumber = rawNumber ?: "",
                normalizedNumber = "",
                classification = CLASS_UNKNOWN_NUMBER,
                score = 50,
                confidence = "No caller ID",
                evidence = listOf("Caller number unavailable or withheld. Caller ID can be spoofed.")
            )
        }

        val root = try {
            if (rulesJson.isNullOrBlank()) JSONObject() else JSONObject(rulesJson)
        } catch (_: Exception) {
            JSONObject()
        }

        // 1. User manual correction override
        val corrections = root.optJSONObject("corrections")
        if (corrections != null && corrections.has(norm)) {
            val corr = corrections.getJSONObject(norm)
            val cls = corr.optString("classification", CLASS_UNKNOWN_NUMBER)
            return CallerReputationResult(
                rawNumber = rawNumber ?: "",
                normalizedNumber = norm,
                classification = cls,
                score = if (cls == CLASS_HIGH_RISK) 10 else if (cls == CLASS_KNOWN_CONTACT || cls == CLASS_VERIFIED_BUSINESS) 90 else 50,
                confidence = "High (User-verified override)",
                evidence = listOf("User corrected classification to $cls.")
            )
        }

        // 2. Personal blocklist
        val blocklist = root.optJSONArray("blocklist") ?: JSONArray()
        for (i in 0 until blocklist.length()) {
            val item = blocklist.optJSONObject(i) ?: continue
            if (normalizePhoneNumber(item.optString("phone")) == norm) {
                return CallerReputationResult(
                    rawNumber = rawNumber ?: "",
                    normalizedNumber = norm,
                    classification = CLASS_HIGH_RISK,
                    score = 10,
                    confidence = "High (Personal blocklist)",
                    evidence = listOf("Matches your personal blocklist: ${item.optString("note", "Blocked")}")
                )
            }
        }

        // 3. Official verified short code
        verifiedHelplines[norm]?.let { org ->
            return CallerReputationResult(
                rawNumber = rawNumber ?: "",
                normalizedNumber = norm,
                classification = CLASS_VERIFIED_BUSINESS,
                score = 95,
                confidence = "High (Official helpline registry)",
                evidence = listOf("Official helpline: $org")
            )
        }

        // 4. Personal allowlist
        val allowlist = root.optJSONArray("allowlist") ?: JSONArray()
        for (i in 0 until allowlist.length()) {
            val item = allowlist.optJSONObject(i) ?: continue
            if (normalizePhoneNumber(item.optString("phone")) == norm) {
                val bizEvidence = item.optString("verifiedEvidence", "")
                val cls = if (bizEvidence.isNotBlank()) CLASS_VERIFIED_BUSINESS else CLASS_KNOWN_CONTACT
                return CallerReputationResult(
                    rawNumber = rawNumber ?: "",
                    normalizedNumber = norm,
                    classification = cls,
                    score = 90,
                    confidence = "High (Allowlist)",
                    evidence = listOf("Matches your allowlist (${item.optString("label", "Trusted")}).")
                )
            }
        }

        // 5. Device contacts
        if (!contactName.isNullOrBlank()) {
            return CallerReputationResult(
                rawNumber = rawNumber ?: "",
                normalizedNumber = norm,
                classification = CLASS_KNOWN_CONTACT,
                score = 85,
                confidence = "High (Device contacts)",
                evidence = listOf("Saved in your phone contacts as \"$contactName\".")
            )
        }

        // 6. Local known scam DB & user reports
        val evidence = mutableListOf<String>()
        var signals = 0
        localKnownScamNumbers[norm]?.let { reason ->
            evidence.add(reason)
            signals += 2
        }

        val reports = root.optJSONArray("reports") ?: JSONArray()
        var reportCount = 0
        for (i in 0 until reports.length()) {
            val item = reports.optJSONObject(i) ?: continue
            if (normalizePhoneNumber(item.optString("phone")) == norm) reportCount++
        }
        if (reportCount > 0) {
            evidence.add("$reportCount local user report(s) flagged this number.")
            signals += if (reportCount >= 2) 2 else 1
        }

        if (signals >= 2) {
            return CallerReputationResult(
                rawNumber = rawNumber ?: "",
                normalizedNumber = norm,
                classification = CLASS_HIGH_RISK,
                score = 15,
                confidence = "Medium-High (Local DB / reports)",
                evidence = evidence
            )
        }
        if (signals == 1) {
            return CallerReputationResult(
                rawNumber = rawNumber ?: "",
                normalizedNumber = norm,
                classification = CLASS_POTENTIALLY_SUSPICIOUS,
                score = 35,
                confidence = "Limited (Single local report)",
                evidence = evidence
            )
        }

        // 7. Unknown number — never auto-classified as scam
        return CallerReputationResult(
            rawNumber = rawNumber ?: "",
            normalizedNumber = norm,
            classification = CLASS_UNKNOWN_NUMBER,
            score = 50,
            confidence = "Limited (Not in local contacts or scam DB)",
            evidence = listOf("Unknown number. Unknown does not mean scam, but verify before trusting.")
        )
    }

    fun evaluateWithContext(context: Context, rawNumber: String?): CallerReputationResult {
        val contactName = lookupContactName(context, rawNumber)
        val rulesJson = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_RULES_JSON, null)
        return evaluatePure(rawNumber, contactName, rulesJson)
    }

    fun lookupContactName(context: Context, rawNumber: String?): String? {
        if (rawNumber.isNullOrBlank()) return null
        val granted = ContextCompat.checkSelfPermission(
            context,
            android.Manifest.permission.READ_CONTACTS
        ) == PackageManager.PERMISSION_GRANTED
        if (!granted) return null

        return try {
            val uri = Uri.withAppendedPath(
                ContactsContract.PhoneLookup.CONTENT_FILTER_URI,
                Uri.encode(rawNumber)
            )
            context.contentResolver.query(
                uri,
                arrayOf(ContactsContract.PhoneLookup.DISPLAY_NAME),
                null,
                null,
                null
            )?.use { cursor ->
                if (cursor.moveToFirst()) cursor.getString(0) else null
            }
        } catch (_: Exception) {
            null
        }
    }
}
