package com.holdon.live

/**
 * Native Kotlin scam phrase analyzer supporting English, Hindi, Hinglish, and Kannada
 * with negation/safe-context protection and deterministic scoring (0..10).
 */
data class ScamEvaluation(
    val score: Double,
    val riskLevel: String,
    val hardStop: Boolean,
    val detectedTactics: List<String>
)

object ScamDetectionEngine {
    private val safeGuard = Regex(
        "\\b(never share|do not share|don't share|won't share|not sharing|banks never ask|warned us)\\b",
        RegexOption.IGNORE_CASE
    )

    private data class Rule(
        val id: String,
        val tactic: String,
        val weight: Double,
        val hardStop: Boolean,
        val respectSafeGuard: Boolean,
        val pattern: Regex
    )

    private val rules = listOf(
        Rule(
            id = "authority",
            tactic = "Authority",
            weight = 2.2,
            hardStop = false,
            respectSafeGuard = false,
            pattern = Regex("\\b(cbi|cyber crime|police inspector|rbi|trai|police station se bol rahe|ಬ್ಯಾಂಕ್ ನಿಂದ|ಪೊಲೀಸ್)\\b", RegexOption.IGNORE_CASE)
        ),
        Rule(
            id = "threats",
            tactic = "Threats",
            weight = 2.0,
            hardStop = true,
            respectSafeGuard = false,
            pattern = Regex("\\b(digital arrest|arrest warrant|non[- ]?bailable|account block ho jayega|nimma account block|account block agutte)\\b", RegexOption.IGNORE_CASE)
        ),
        Rule(
            id = "secrecy",
            tactic = "Secrecy",
            weight = 1.8,
            hardStop = false,
            respectSafeGuard = false,
            pattern = Regex("\\b(do not tell|don't tell|kisi ko mat batana|yaarigu helbedi|idu confidential)\\b", RegexOption.IGNORE_CASE)
        ),
        Rule(
            id = "personal_data",
            tactic = "Personal data",
            weight = 3.0,
            hardStop = true,
            respectSafeGuard = true,
            pattern = Regex("\\b(abhi otp bataiye|otp heli|share.{0,15}otp|anydesk|teamviewer|screen share)\\b", RegexOption.IGNORE_CASE)
        ),
        Rule(
            id = "money",
            tactic = "Money",
            weight = 3.2,
            hardStop = true,
            respectSafeGuard = true,
            pattern = Regex("\\b(safe custody|safe account|rbi verification account|transfer.{0,15}money|paise bhejo)\\b", RegexOption.IGNORE_CASE)
        )
    )

    fun analyze(utterances: List<String>): ScamEvaluation {
        val matched = mutableSetOf<String>()
        val tactics = linkedSetOf<String>()
        var score = 0.0
        var hardStop = false

        for (raw in utterances) {
            val text = raw.trim()
            if (text.isEmpty()) continue
            val guarded = safeGuard.containsMatchIn(text)
            for (rule in rules) {
                if (rule.respectSafeGuard && guarded) continue
                if (rule.pattern.containsMatchIn(text)) {
                    if (rule.hardStop) hardStop = true
                    tactics.add(rule.tactic)
                    if (matched.add(rule.id)) {
                        score += rule.weight
                    }
                }
            }
        }

        val clamped = score.coerceIn(0.0, 10.0)
        val level = when {
            clamped >= 9.0 -> "CRITICAL"
            clamped >= 7.0 -> "HIGH"
            clamped >= 4.0 -> "CAUTION"
            else -> "LOW"
        }
        return ScamEvaluation(clamped, level, hardStop, tactics.toList())
    }
}
