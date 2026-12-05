package com.holdon.live

import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer

class HoldOnSpeechRecognizer(
    private val context: Context,
    private val onPartial: (String) -> Unit,
    private val onFinal: (String) -> Unit,
    private val onError: (String, Int) -> Unit
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private var recognizer: SpeechRecognizer? = null
    private var active = false
    private var currentLang = "en-IN"

    fun start(langCode: String) {
        currentLang = langCode.ifBlank { "en-IN" }
        active = true
        mainHandler.post {
            if (!SpeechRecognizer.isRecognitionAvailable(context)) {
                active = false
                onError("Android system speech recognition is unavailable on this device. Use paste transcript instead.", -1)
                return@post
            }
            destroyRecognizer()
            recognizer = SpeechRecognizer.createSpeechRecognizer(context).apply {
                setRecognitionListener(listener)
            }
            beginListening()
        }
    }

    fun stop() {
        active = false
        mainHandler.post { destroyRecognizer() }
    }

    private fun beginListening() {
        if (!active) return
        val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, currentLang)
            putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
        }
        try {
            recognizer?.startListening(intent)
        } catch (e: Exception) {
            onError(e.message ?: "Unable to start Android speech recognition.", -2)
        }
    }

    private fun destroyRecognizer() {
        try {
            recognizer?.cancel()
            recognizer?.destroy()
        } catch (_: Exception) {
        }
        recognizer = null
    }

    private val listener = object : RecognitionListener {
        override fun onReadyForSpeech(params: Bundle?) {}
        override fun onBeginningOfSpeech() {}
        override fun onRmsChanged(rmsdB: Float) {}
        override fun onBufferReceived(buffer: ByteArray?) {}
        override fun onEndOfSpeech() {}

        override fun onError(error: Int) {
            if (!active) return
            if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                mainHandler.postDelayed({ beginListening() }, 250)
                return
            }
            if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                active = false
                onError("Microphone permission denied. Use paste transcript fallback.", error)
                return
            }
            onError("Speech service notice (code $error). Paste transcript fallback remains active.", error)
        }

        override fun onResults(results: Bundle?) {
            val texts = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            val text = texts?.firstOrNull()?.trim()
            if (!text.isNullOrEmpty()) {
                onFinal(text)
            }
            if (active) {
                mainHandler.postDelayed({ beginListening() }, 200)
            }
        }

        override fun onPartialResults(partialResults: Bundle?) {
            val texts = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
            val text = texts?.firstOrNull()?.trim()
            if (!text.isNullOrEmpty()) {
                onPartial(text)
            }
        }

        override fun onEvent(eventType: Int, params: Bundle?) {}
    }
}
