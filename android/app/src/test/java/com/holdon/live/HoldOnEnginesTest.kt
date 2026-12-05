package com.holdon.live

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class HoldOnEnginesTest {

    @Test
    fun unknownNumberIsNotAutoClassifiedAsScam() {
        val res = CallerReputationEngine.evaluatePure("+919123456789", null, null)
        assertEquals(CallerReputationEngine.CLASS_UNKNOWN_NUMBER, res.classification)
    }

    @Test
    fun knownContactMatchesProperly() {
        val res = CallerReputationEngine.evaluatePure("9876543210", "Amma", null)
        assertEquals(CallerReputationEngine.CLASS_KNOWN_CONTACT, res.classification)
    }

    @Test
    fun blocklistAndCorrectionOverrideWork() {
        val blockRules = """{"blocklist":[{"phone":"+919000011111","note":"Spam"}]}"""
        val blocked = CallerReputationEngine.evaluatePure("9000011111", null, blockRules)
        assertEquals(CallerReputationEngine.CLASS_HIGH_RISK, blocked.classification)

        val correctedRules = """{"corrections":{"+919000011111":{"classification":"Known Contact"}}}"""
        val corrected = CallerReputationEngine.evaluatePure("9000011111", null, correctedRules)
        assertEquals(CallerReputationEngine.CLASS_KNOWN_CONTACT, corrected.classification)
    }

    @Test
    fun hinglishAndKannadaDetectionAndOtpNegationGuard() {
        val safe = ScamDetectionEngine.analyze(listOf("I will never share my OTP with anyone"))
        assertEquals(0.0, safe.score, 0.01)
        assertFalse(safe.hardStop)

        val hinglish = ScamDetectionEngine.analyze(
            listOf("Police station se bol rahe hain. Abhi OTP bataiye, account block ho jayega.")
        )
        assertTrue(hinglish.hardStop)
        assertTrue(hinglish.score >= 7.0)

        val kannada = ScamDetectionEngine.analyze(
            listOf("Nimma account block agutte, OTP heli. Idu confidential, yaarigu helbedi.")
        )
        assertTrue(kannada.hardStop)
        assertTrue(kannada.detectedTactics.contains("Secrecy"))
    }
}
