package com.vinci.scopo

import android.Manifest.permission.*
import android.content.Intent
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.media.MediaRecorder
import android.net.Uri
import android.os.*
import android.util.Base64
import android.view.WindowManager
import android.webkit.*
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts.*
import androidx.core.content.FileProvider
import androidx.core.view.*
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.*

private const val HOST = "appassets.androidplatform.net"

class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private var grav: MediaRecorder? = null
    private var escuro: Boolean? = null
    private var pedido: ((Boolean) -> Unit)? = null
    private var escolha: ValueCallback<Array<Uri>>? = null
    private val permitir = registerForActivityResult(RequestMultiplePermissions()) { r -> pedido?.invoke(r.filterKeys { it != POST_NOTIFICATIONS }.values.all { it }); pedido = null }
    private val escolher = registerForActivityResult(OpenMultipleDocuments()) { escolha?.onReceiveValue(it.toTypedArray()); escolha = null }
    private fun limpo(s: String) = s.filter { it.isLetterOrDigit() || it == '-' }
    private fun trecho(id: String) = File(File(cacheDir, "gravacao").apply { mkdirs() }, limpo(id) + ".m4a")
    private fun tem(p: String) = checkSelfPermission(p) == PERMISSION_GRANTED
    private fun pedir(ps: List<String>, f: (Boolean) -> Unit) { if (ps.all { tem(it) }) f(true) else { pedido = f; permitir.launch(ps.toTypedArray()) } }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        web = WebView(this); setContentView(web)
        ViewCompat.setOnApplyWindowInsetsListener(web) { v, i -> val s = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()); v.setPadding(s.left, s.top, s.right, s.bottom); (v.parent as? android.view.View)?.setBackgroundColor(if (escuro ?: (resources.configuration.uiMode and 48 == 32)) 0xFF000000.toInt() else 0xFFFAF9F6.toInt()); WindowInsetsCompat.CONSUMED }
        val pacote = WebViewAssetLoader.Builder().addPathHandler("/_gravacao/") { p -> trecho(p.removeSuffix(".m4a")).takeIf { it.exists() }?.let { WebResourceResponse("audio/mp4", null, FileInputStream(it)) } }.addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; allowFileAccess = false; allowContentAccess = false; setSupportZoom(false); textZoom = 100 }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? = pacote.shouldInterceptRequest(r.url)?.apply {
                val n = r.url.path ?: ""; if (n.endsWith(".mjs") || n.endsWith(".js")) mimeType = "text/javascript" else if (n.endsWith(".wasm")) mimeType = "application/wasm"
                responseHeaders = (responseHeaders ?: emptyMap()) + mapOf("Cross-Origin-Opener-Policy" to "same-origin", "Cross-Origin-Embedder-Policy" to "require-corp", "Cross-Origin-Resource-Policy" to "same-origin")
            }
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean { if (r.url.host == HOST) return false; if (r.url.scheme in listOf("https", "obsidian", "mailto")) runCatching { startActivity(Intent(Intent.ACTION_VIEW, r.url)) }; return true }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(r: PermissionRequest) { if (r.origin.host != HOST || r.resources.any { it != PermissionRequest.RESOURCE_VIDEO_CAPTURE }) return r.deny(); pedir(listOf(CAMERA)) { if (it) r.grant(r.resources) else r.deny() } }
            override fun onShowFileChooser(v: WebView, c: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean { escolha?.onReceiveValue(null); escolha = c; escolher.launch(arrayOf("*/*")); return true }
        }
        web.addJavascriptInterface(Ponte(), "ScopoAndroid")
        web.loadUrl("https://$HOST/index.html")
    }
    override fun onDestroy() { parar(); web.destroy(); super.onDestroy() }

    private fun gravar(id: String) {
        val antigo = grav
        startForegroundService(Intent(this, GravacaoService::class.java))
        @Suppress("DEPRECATION") val m = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(this) else MediaRecorder()
        m.setAudioSource(MediaRecorder.AudioSource.MIC); m.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4); m.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
        m.setAudioSamplingRate(44100); m.setAudioChannels(1); m.setAudioEncodingBitRate(64000); m.setOutputFile(trecho(id)); m.prepare(); m.start()
        grav = m; antigo?.let { runCatching { it.stop() }; it.release() } // o novo já está gravando quando o anterior fecha
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    }
    private fun parar() { grav?.let { runCatching { it.stop() }; it.release() }; grav = null; stopService(Intent(this, GravacaoService::class.java)); window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) }

    inner class Ponte {
        private fun responder(id: String, ok: Boolean, v: Any?) = runOnUiThread { web.evaluateJavascript("window.scopoResposta(${JSONObject.quote(id)},$ok,${if (v is String) JSONObject.quote(v) else "true"})", null) }
        @JavascriptInterface fun chamar(rid: String, json: String) {
            val d = JSONObject(json); val id = d.optString("id")
            val pasta = File(cacheDir, "entrega/" + limpo(id)); fun arq(n: String) = File(pasta, n.replace('/', '-'))
            if (d.getString("acao") == "juntar") { runCatching { pasta.mkdirs(); FileOutputStream(arq(d.getString("nome")), true).use { it.write(Base64.decode(d.getString("b64"), Base64.DEFAULT)) } }.fold({ responder(rid, true, true) }, { responder(rid, false, it.message ?: "erro") }); return }
            runOnUiThread {
                runCatching {
                    when (d.getString("acao")) {
                        "tatil" -> { getSystemService(Vibrator::class.java).vibrate(VibrationEffect.createPredefined(if (d.optBoolean("forte")) VibrationEffect.EFFECT_CLICK else VibrationEffect.EFFECT_TICK)); responder(rid, true, true) }
                        "permitir" -> pedir(listOf(RECORD_AUDIO) + if (Build.VERSION.SDK_INT >= 33 && !tem(RECORD_AUDIO)) listOf(POST_NOTIFICATIONS) else emptyList()) { responder(rid, it, if (it) true else "microfone bloqueado") }
                        "tema" -> { escuro = d.optBoolean("escuro", true); WindowCompat.getInsetsController(window, web).apply { isAppearanceLightStatusBars = escuro == false; isAppearanceLightNavigationBars = escuro == false }; ViewCompat.requestApplyInsets(web); responder(rid, true, true) }
                        "gravar" -> { gravar(id); responder(rid, true, true) }
                        "parar" -> { parar(); responder(rid, true, true) }
                        "apagar" -> { trecho(id).delete(); responder(rid, true, true) }
                        "compartilhar" -> { val ns = d.getJSONArray("nomes"); val us = ArrayList((0 until ns.length()).map { FileProvider.getUriForFile(this@MainActivity, "com.vinci.scopo.arquivos", arq(ns.getString(it))) }); startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND_MULTIPLE).setType("*/*").putParcelableArrayListExtra(Intent.EXTRA_STREAM, us).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), null)); responder(rid, true, true) }
                        else -> responder(rid, false, "ação desconhecida")
                    }
                }.onFailure { responder(rid, false, it.message ?: "erro") }
            }
        }
    }
}
