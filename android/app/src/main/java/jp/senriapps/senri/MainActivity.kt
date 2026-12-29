package jp.senriapps.senri

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.BufferedWriter
import java.io.File
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.InetAddress
import java.net.ServerSocket
import java.net.URLDecoder
import java.net.URLEncoder
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    companion object {
        private const val SITE_URL = "https://potatosalad-san.github.io/Shogi-analyzer-for-pc/"
        private const val OAUTH_PORT = 53682
    }

    private lateinit var webView: WebView
    private val ioPool = Executors.newCachedThreadPool()
    private var engineProcess: Process? = null
    private var engineWriter: BufferedWriter? = null
    private var activeEngineId: String = "bundled-11micro"
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = fileChooserCallback
        fileChooserCallback = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data!!
        val uris = mutableListOf<Uri>()
        data.clipData?.let { clip ->
            for (i in 0 until clip.itemCount) {
                clip.getItemAt(i).uri?.let { uris.add(it) }
            }
        }
        if (uris.isEmpty()) {
            data.data?.let { uris.add(it) }
        }
        cb.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
    }

    private data class BundledEngine(val id: String, val name: String, val libName: String)

    private val bundledEngines = listOf(
        BundledEngine("bundled-11micro", "やねうら王（11micro用・内蔵）", "libyaneuraou_11micro.so"),
        BundledEngine("bundled-11mini", "やねうら王（11mini用・内蔵）", "libyaneuraou_11mini.so")
    )

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = getSharedPreferences("senri_engine", MODE_PRIVATE)
        activeEngineId = prefs.getString("active", "bundled-11micro") ?: "bundled-11micro"

        webView = WebView(this)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            userAgentString = userAgentString.replace("; wv", "")
        }

        webView.addJavascriptInterface(AndroidEngineBridge(), "AndroidEngine")
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = filePathCallback

                val accepts = fileChooserParams?.acceptTypes?.filter { it.isNotBlank() } ?: emptyList()
                val wantsImage = accepts.isNotEmpty() && accepts.all { it.startsWith("image/") }

                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = if (wantsImage) "image/*" else "*/*"
                    if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                }
                return try {
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    fileChooserCallback = null
                    false
                }
            }
        }
        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView, url: String?, favicon: android.graphics.Bitmap?) {
                super.onPageStarted(view, url, favicon)
                injectNativeEngineShim(view)
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val target = request.url.toString()
                if (!target.startsWith(SITE_URL)) {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                    return true
                }
                return false
            }
        }

        webView.loadUrl(SITE_URL)
    }

    private fun injectNativeEngineShim(view: WebView) {
        val js = """
            (function() {
              if (window.nativeEngine && window.nativeEngine.__android) return;
              const pending = {};
              let seq = 1;
              let lineCb = null;
              window.__androidResolve = function(id, jsonStr) {
                const fn = pending[id];
                if (!fn) return;
                delete pending[id];
                try { fn(JSON.parse(jsonStr)); } catch (e) { fn(null); }
              };
              window.__androidEngineLine = function(line) {
                if (lineCb) lineCb(line);
              };
              function toB64(buf) {
                const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
                let bin = '';
                const chunk = 0x8000;
                for (let i = 0; i < bytes.length; i += chunk) {
                  bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
                }
                return btoa(bin);
              }
              window.nativeEngine = {
                __android: true,
                platform: 'android',
                list: () => Promise.resolve(JSON.parse(AndroidEngine.list())),
                add: () => Promise.resolve(null),
                rename: () => Promise.resolve(),
                remove: () => Promise.resolve(),
                select: (id) => { AndroidEngine.select(String(id || '')); return Promise.resolve(); },
                start: () => Promise.resolve(JSON.parse(AndroidEngine.start())),
                evalPut: (id, files) => {
                  if (!id || !files || !files.nn) return Promise.resolve(null);
                  const nnB64 = toB64(files.nn);
                  const progB64 = files.progress ? toB64(files.progress) : '';
                  const dir = AndroidEngine.evalPut(String(id), nnB64, progB64);
                  return Promise.resolve(dir || null);
                },
                send: (t) => { if (typeof t === 'string') AndroidEngine.send(t); },
                onLine: (f) => { lineCb = f; },
                googleLogin: (clientId) => new Promise((resolve) => {
                  const id = seq++;
                  pending[id] = resolve;
                  AndroidEngine.googleLogin(id, String(clientId || ''));
                })
              };
            })();
        """.trimIndent()
        view.evaluateJavascript(js, null)
    }

    private fun sendLineToJs(line: String) {
        val quoted = JSONObject.quote(line)
        runOnUiThread {
            webView.evaluateJavascript("window.__androidEngineLine && window.__androidEngineLine($quoted);", null)
        }
    }

    private fun resolveJs(reqId: Int, obj: JSONObject) {
        val quoted = JSONObject.quote(obj.toString())
        runOnUiThread {
            webView.evaluateJavascript("window.__androidResolve && window.__androidResolve($reqId, $quoted);", null)
        }
    }

    private fun findEngineFile(libName: String): File {
        return File(applicationInfo.nativeLibraryDir, libName)
    }

    inner class AndroidEngineBridge {
        @JavascriptInterface
        fun list(): String {
            val arr = JSONArray()
            val available = mutableListOf<BundledEngine>()
            for (eng in bundledEngines) {
                if (findEngineFile(eng.libName).exists()) {
                    available.add(eng)
                    arr.put(JSONObject().put("id", eng.id).put("name", eng.name))
                }
            }
            if (available.none { it.id == activeEngineId } && available.isNotEmpty()) {
                activeEngineId = available.first().id
            }
            return JSONObject()
                .put("engines", arr)
                .put("active", if (available.isNotEmpty()) activeEngineId else JSONObject.NULL)
                .toString()
        }

        @JavascriptInterface
        fun select(id: String) {
            if (bundledEngines.any { it.id == id }) {
                activeEngineId = id
                getSharedPreferences("senri_engine", MODE_PRIVATE).edit().putString("active", id).apply()
            }
        }

        @JavascriptInterface
        fun start(): String {
            val eng = bundledEngines.find { it.id == activeEngineId } ?: bundledEngines.first()
            val bin = findEngineFile(eng.libName)
            if (!bin.exists()) {
                return JSONObject()
                    .put("ok", false)
                    .put("error", "エンジンファイルが見つかりません: ${eng.libName}")
                    .toString()
            }
            try {
                engineProcess?.destroy()
                engineProcess = null
                engineWriter = null

                val pb = ProcessBuilder(bin.absolutePath)
                pb.directory(filesDir)
                val proc = pb.start()
                engineProcess = proc
                engineWriter = BufferedWriter(OutputStreamWriter(proc.outputStream, Charsets.UTF_8))

                ioPool.execute {
                    try {
                        BufferedReader(InputStreamReader(proc.inputStream, Charsets.UTF_8)).use { reader ->
                            var line: String?
                            while (reader.readLine().also { line = it } != null) {
                                sendLineToJs(line!!)
                            }
                        }
                    } catch (_: Exception) {
                    }
                    val code = try { proc.waitFor() } catch (_: Exception) { -1 }
                    sendLineToJs("info string engine exited $code")
                }

                ioPool.execute {
                    try {
                        BufferedReader(InputStreamReader(proc.errorStream, Charsets.UTF_8)).use { reader ->
                            var line: String?
                            while (reader.readLine().also { line = it } != null) {
                                sendLineToJs("info string stderr $line")
                            }
                        }
                    } catch (_: Exception) {
                    }
                }

                return JSONObject()
                    .put("ok", true)
                    .put("path", bin.absolutePath)
                    .put("id", eng.id)
                    .put("name", eng.name)
                    .toString()
            } catch (e: Exception) {
                return JSONObject()
                    .put("ok", false)
                    .put("error", "エンジン起動エラー: ${e.message}")
                    .toString()
            }
        }

        @JavascriptInterface
        fun evalPut(id: String, nnB64: String, progB64: String): String {
            return try {
                val safe = id.replace(Regex("[^\\w\\u3040-\\u30ff\\u4e00-\\u9fff-]"), "_").take(80).ifEmpty { "set" }
                val dir = File(filesDir, "evals/$safe")
                dir.mkdirs()
                File(dir, "nn.bin").writeBytes(Base64.decode(nnB64, Base64.DEFAULT))
                val progFile = File(dir, "progress.bin")
                if (progB64.isNotEmpty()) {
                    progFile.writeBytes(Base64.decode(progB64, Base64.DEFAULT))
                } else if (progFile.exists()) {
                    progFile.delete()
                }
                dir.absolutePath
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun send(cmd: String) {
            ioPool.execute {
                try {
                    engineWriter?.apply {
                        write(cmd)
                        newLine()
                        flush()
                    }
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun googleLogin(reqId: Int, clientId: String) {
            if (!clientId.endsWith(".apps.googleusercontent.com")) {
                resolveJs(reqId, JSONObject().put("ok", false).put("error", "クライアントIDが正しくありません"))
                return
            }
            ioPool.execute {
                var server: ServerSocket? = null
                try {
                    val rng = SecureRandom()
                    val rawBytes = ByteArray(24).also { rng.nextBytes(it) }
                    val rawNonce = Base64.encodeToString(rawBytes, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)
                    val nonceHash = MessageDigest.getInstance("SHA-256").digest(rawNonce.toByteArray(Charsets.UTF_8))
                        .joinToString("") { "%02x".format(it) }
                    val stateBytes = ByteArray(16).also { rng.nextBytes(it) }
                    val state = Base64.encodeToString(stateBytes, Base64.URL_SAFE or Base64.NO_PADDING or Base64.NO_WRAP)

                    server = ServerSocket(OAUTH_PORT, 4, InetAddress.getByName("127.0.0.1"))
                    server.soTimeout = 180_000

                    val authUrl = "https://accounts.google.com/o/oauth2/v2/auth?" +
                        "client_id=${URLEncoder.encode(clientId, "UTF-8")}" +
                        "&redirect_uri=${URLEncoder.encode("http://localhost:$OAUTH_PORT/", "UTF-8")}" +
                        "&response_type=id_token" +
                        "&scope=${URLEncoder.encode("openid email profile", "UTF-8")}" +
                        "&nonce=$nonceHash" +
                        "&state=$state" +
                        "&prompt=select_account"

                    runOnUiThread {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(authUrl)))
                    }

                    var finished = false
                    while (!finished) {
                        val sock = server.accept()
                        sock.use { s ->
                            val reader = BufferedReader(InputStreamReader(s.getInputStream(), Charsets.UTF_8))
                            val reqLine = reader.readLine() ?: return@use
                            var contentLength = 0
                            while (true) {
                                val h = reader.readLine() ?: break
                                if (h.isEmpty()) break
                                if (h.lowercase().startsWith("content-length:")) {
                                    contentLength = h.substringAfter(":").trim().toIntOrNull() ?: 0
                                }
                            }
                            val out = s.getOutputStream()
                            if (reqLine.startsWith("POST /cb")) {
                                val bodyChars = CharArray(contentLength.coerceAtMost(20000))
                                var read = 0
                                while (read < bodyChars.size) {
                                    val r = reader.read(bodyChars, read, bodyChars.size - read)
                                    if (r <= 0) break
                                    read += r
                                }
                                val body = String(bodyChars, 0, read)
                                out.write("HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n".toByteArray())
                                out.flush()

                                val params = body.split("&").mapNotNull {
                                    val kv = it.split("=", limit = 2)
                                    if (kv.size == 2) URLDecoder.decode(kv[0], "UTF-8") to URLDecoder.decode(kv[1], "UTF-8") else null
                                }.toMap()

                                finished = true
                                if (params["state"] != state) {
                                    resolveJs(reqId, JSONObject().put("ok", false).put("error", "state が一致しません"))
                                } else {
                                    val token = params["id_token"]
                                    if (token.isNullOrEmpty()) {
                                        resolveJs(reqId, JSONObject().put("ok", false).put("error", params["error"] ?: "トークンを受け取れませんでした"))
                                    } else {
                                        resolveJs(reqId, JSONObject().put("ok", true).put("idToken", token).put("rawNonce", rawNonce))
                                    }
                                }
                            } else {
                                val html = "<meta charset=\"utf-8\"><body style=\"font-family:sans-serif;padding:2em\"><h2 id=\"m\">処理中…</h2><script>fetch(\"/cb\",{method:\"POST\",body:location.hash.slice(1)}).then(function(){document.getElementById(\"m\").textContent=\"ログインしました。SENRIアプリに戻ってください。\"})</script>"
                                val bytes = html.toByteArray(Charsets.UTF_8)
                                out.write("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: ${bytes.size}\r\nConnection: close\r\n\r\n".toByteArray())
                                out.write(bytes)
                                out.flush()
                            }
                        }
                    }
                } catch (e: Exception) {
                    resolveJs(reqId, JSONObject().put("ok", false).put("error", "ログインに失敗しました: ${e.message}"))
                } finally {
                    try { server?.close() } catch (_: Exception) {}
                }
            }
        }
    }

    override fun onDestroy() {
        engineProcess?.destroy()
        super.onDestroy()
    }
}
